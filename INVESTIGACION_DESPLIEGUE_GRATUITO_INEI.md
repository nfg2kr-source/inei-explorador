# Investigacion de despliegue gratuito para la herramienta web INEI

Fecha: 2026-05-11

## Pregunta

Evaluar si es posible lanzar el proyecto en GitHub Pages u otra plataforma gratuita, considerando que el proyecto educativo busca publicar una herramienta web de exploracion ciudadana sobre datos publicos INEI.

## Respuesta corta

Si, es posible lanzar una primera version en **GitHub Pages** si la aplicacion es estatica:

- frontend exportado como HTML/CSS/JS;
- datos curados pequenos en JSON/CSV/Parquet liviano;
- mapas como GeoJSON simplificado o tiles pequenos;
- sin backend FastAPI;
- sin PostGIS;
- sin servir los 17.07 GB de data original desde la web.

Pero GitHub Pages no sirve como plataforma unica para todo el proyecto si queremos:

- API Python/FastAPI;
- consultas dinamicas DuckDB en servidor;
- PostGIS;
- tiles grandes;
- descargas masivas;
- publicar la data original completa dentro del sitio.

La estrategia gratuita mas realista es separar el proyecto en tres capas:

```text
codigo y web publica
  -> GitHub Pages o Cloudflare Pages

datos curados livianos para la app
  -> dentro del build estatico o en hosting de assets

datos originales / snapshots grandes
  -> GitHub Releases, Zenodo o Internet Archive
```

## Limites relevantes verificados

### GitHub Pages

GitHub Pages es viable para una web estatica educativa, pero tiene limites importantes:

- repositorio fuente recomendado: maximo 1 GB;
- sitio publicado: maximo 1 GB;
- despliegues con timeout de 10 minutos;
- limite suave de ancho de banda: 100 GB al mes;
- limite suave de 10 builds por hora si no se usa un workflow personalizado.

Ademas, GitHub bloquea archivos de repositorio mayores a 100 MiB y advierte a partir de 50 MiB.

Implicacion para este proyecto: no debemos versionar ni publicar los 17.07 GB descargados dentro del repo web. La data cruda debe quedar fuera del repositorio publico principal o publicarse como release/dataset externo.

### Next.js en modo estatico

Next.js permite generar una exportacion estatica con `output: 'export'`. En ese modo, `next build` produce una carpeta `out` con HTML/CSS/JS que puede alojarse en cualquier servidor estatico.

Implicacion: podemos usar Next.js + React + TypeScript y aun asi desplegar en GitHub Pages, siempre que evitemos funciones que necesitan servidor.

Limitaciones en modo estatico:

- no Server Actions;
- no rutas dinamicas que dependan de datos no conocidos al build;
- no Route Handlers dinamicos;
- no cookies/headers/rewrites del servidor;
- no ISR;
- no optimizacion de imagen default de Next.

## Comparacion de plataformas gratuitas

| Plataforma | Sirve para | Ventaja | Limite/riesgo | Veredicto |
|---|---|---|---|---|
| GitHub Pages | Web estatica, documentacion, MVP inicial | Gratis, simple, integrado a GitHub | Sitio <= 1 GB, sin backend, repo no apto para 17 GB | Buena para MVP estatico |
| Cloudflare Pages | Web estatica moderna, frontend publico | Muy buen CDN, 20,000 archivos en plan Free | assets estaticos individuales pequenos; funciones cuentan como Workers | Mejor opcion gratuita para frontend publico si aceptamos Cloudflare |
| Vercel Hobby | Next.js con funciones limitadas | Excelente DX para Next.js | limites de uso; Hobby es personal/no comercial; archivos estaticos grandes no convienen | Bueno para demo, menos ideal si queremos evitar dependencia |
| Netlify Free | Web estatica/Jamstack | Despliegue simple, funciones y CDN | plan Free usa creditos mensuales duros; si se agotan pausa sitios | Alternativa, no primera opcion |
| Render Free | FastAPI o backend simple | Permite Python backend gratis | duerme/suspende, 750 horas, sin disco persistente; Postgres free expira 30 dias | Solo demo backend, no base estable |
| Hugging Face Spaces | Demo Python/Docker | Gratis con 2 CPU, 16 GB RAM y 50 GB de disco no persistente | orientado a demos; no persistente por defecto | Bueno para demo educativa o laboratorio |
| Cloudflare Workers + D1 | API ligera serverless | 100,000 requests/dia en Workers Free; D1 free para prototipos | no es FastAPI; D1 free tiene 500 MB por DB y limites diarios | Buena si aceptamos API TypeScript ligera |
| Cloudflare R2 | Assets/datos curados | 10 GB-mes gratis y sin egress cobrado | operaciones pueden costar; 17 GB excede free tier estable | Bueno para assets curados, no data completa gratis |
| GitHub Releases | Snapshots descargables | hasta 1000 assets por release, cada archivo < 2 GiB, sin limite total de release ni bandwidth indicado | no es CDN de producto; no ideal para tiles/API | Bueno para publicar paquetes de datos |
| Zenodo | Dataset publico con DOI | hasta 100 archivos y 50 GB por deposito | proceso mas academico; no es hosting dinamico | Muy bueno para preservar snapshot de datos |
| Internet Archive | Archivo publico grande | tolera archivos grandes; preservacion publica | UX y disponibilidad menos controlables | Bueno como espejo/preservacion |

## Arquitecturas gratuitas posibles

### Opcion A: MVP 100% estatico en GitHub Pages

```text
GitHub repo
  -> GitHub Actions
  -> Next.js static export / Observable Framework / Vite
  -> GitHub Pages
  -> JSON/GeoJSON pequenos dentro de public/
  -> enlaces a datos completos en GitHub Releases o Zenodo
```

Ventajas:

- cero costo;
- muy simple de mantener;
- ideal para primera demo educativa;
- transparente para estudiantes y colaboradores;
- no requiere backend.

Condiciones:

- preparar datasets pequenos y agregados;
- evitar archivos > 100 MB en el repo;
- mantener el sitio final por debajo de 1 GB;
- no usar FastAPI en produccion para esta fase;
- precomputar indicadores.

Veredicto: **recomendado para el primer lanzamiento publico** si el objetivo es validar experiencia y narrativa.

### Opcion B: Cloudflare Pages para frontend, datos curados en assets externos

```text
GitHub repo
  -> Cloudflare Pages
  -> frontend estatico
  -> datos pequenos en public/
  -> assets medianos en R2 o GitHub Releases
```

Ventajas:

- mejor CDN que GitHub Pages;
- buen camino para crecer hacia Workers;
- puede manejar frontend publico con buen rendimiento;
- plan Free sirve para un proyecto educativo ligero.

Condiciones:

- revisar tamano de archivos individuales;
- R2 solo es gratis hasta cierto uso;
- si se usan Pages Functions, entran limites de Workers.

Veredicto: **mejor opcion gratuita para el frontend si queremos algo mas robusto que GitHub Pages**.

### Opcion C: Cloudflare Pages + Workers + D1

```text
Cloudflare Pages
  -> frontend
Cloudflare Workers
  -> API ligera en TypeScript
Cloudflare D1
  -> SQLite serverless para catalogo/metadata/indicadores pequenos
R2
  -> assets curados
```

Ventajas:

- todo corre en una plataforma gratuita o casi gratuita al inicio;
- Workers Free permite 100,000 requests/dia;
- D1 Free permite prototipar sin pagar;
- buena latencia global.

Costo tecnico:

- implica cambiar la API recomendada de FastAPI/Python a TypeScript/Hono o similar para produccion gratuita;
- D1 no reemplaza PostGIS;
- no sirve para analisis pesados sobre 17 GB.

Veredicto: **buena segunda fase si queremos API gratis**, pero solo para endpoints livianos.

### Opcion D: Frontend gratuito + FastAPI gratis en Render

```text
Cloudflare Pages / GitHub Pages
  -> frontend
Render Free
  -> FastAPI
```

Ventajas:

- mantiene Python/FastAPI;
- rapido de probar;
- sirve para demo.

Problemas:

- servicios Free pueden suspenderse;
- Render Free no tiene disco persistente;
- Free Postgres expira a los 30 dias;
- no conviene para experiencia publica que debe sentirse siempre disponible.

Veredicto: **sirve para demo tecnica, no como lanzamiento publico estable**.

### Opcion E: Hugging Face Spaces para demo interactiva

```text
Hugging Face Space
  -> Docker/Static/Gradio/Streamlit
  -> demo de exploracion
```

Ventajas:

- gratis;
- permite Python;
- 16 GB RAM, 2 CPU y 50 GB de disco no persistente por defecto;
- bueno para mostrar el potencial educativo.

Problemas:

- no es la experiencia web final que imaginamos;
- el disco no persistente obliga a reconstruir o descargar datos;
- esta mas orientado a demos que a producto web ciudadano.

Veredicto: **bueno como laboratorio publico paralelo**, no como frontend principal.

## Recomendacion final para este proyecto

### Lanzamiento inicial gratis

Usar:

- **GitHub Pages** o **Cloudflare Pages** para el frontend estatico.
- **Next.js static export** si queremos mantener la arquitectura Next/React.
- **JSON/GeoJSON/CSV pequenos** generados desde datos curados.
- **GitHub Releases o Zenodo** para paquetes descargables grandes.
- **Sin backend en la primera version publica**.

Esta fase debe publicar una experiencia ciudadana simple:

- mapa inicial;
- rankings;
- tarjetas de curiosidades;
- comparador territorial;
- paginas de metodologia/fuente;
- enlaces a datos descargables.

### Mejor opcion practica

**Cloudflare Pages para la app publica + GitHub Releases/Zenodo para datasets grandes.**

Razon: Cloudflare Pages es mejor como CDN publico, pero GitHub Pages sigue siendo perfectamente valido para una primera version si queremos maxima simplicidad.

### Opcion mas transparente para educacion

**GitHub Pages + GitHub Releases + Zenodo.**

Razon: todo queda visible, replicable y entendible para estudiantes. Es menos sofisticado, pero comunica mejor la idea de que cualquiera puede construir algo grande con herramientas abiertas.

### Cuando agregar backend

Agregar backend solo cuando haya una necesidad real:

- busqueda que no pueda precomputarse;
- indicadores con filtros combinables;
- consultas territoriales dinamicas;
- personalizacion;
- analisis bajo demanda.

Si se agrega backend y queremos seguir gratis:

1. probar Cloudflare Workers + D1 para API ligera;
2. usar Render/Hugging Face solo para demos Python;
3. pasar a hosting pago minimo cuando FastAPI/PostGIS sean necesarios para la experiencia publica.

## Decision operativa

Para avanzar sin costo y sin bloquear el producto:

1. Preparar un MVP estatico con 3 a 5 datasets curados.
2. Mantener `inei_catalogo_base_datos_2026/` fuera del deploy.
3. Generar archivos pequenos en `data/processed/public/`.
4. Construir la web con Next.js en modo `output: 'export'`.
5. Publicar primero en GitHub Pages o Cloudflare Pages.
6. Publicar snapshots grandes en GitHub Releases o Zenodo.
7. Medir si realmente hace falta backend.

## Fuentes oficiales revisadas

- GitHub Pages limits: https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/github-pages-limits
- GitHub large file limits: https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
- GitHub Releases storage/bandwidth: https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases
- Next.js static export: https://nextjs.org/docs/app/guides/static-exports
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Vercel limits: https://vercel.com/docs/limits
- Netlify pricing: https://www.netlify.com/pricing/
- Render Free: https://render.com/docs/free
- Hugging Face Spaces overview: https://huggingface.co/docs/hub/main/spaces-overview
- Zenodo file limits: https://help.zenodo.org/docs/deposit/manage-files/
