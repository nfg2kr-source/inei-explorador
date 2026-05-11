# Investigacion de stack frontend/backend para la herramienta web INEI

Fecha: 2026-05-11

## Objetivo

Definir un entorno tecnico moderno, limpio y sostenible para lanzar una herramienta web que permita a usuarios generales explorar la data publica descargada de INEI sin sentir que estan usando una herramienta especializada.

## Recomendacion final

Usar un stack separado por responsabilidades:

| Capa | Recomendacion | Uso |
|---|---|---|
| Frontend publico | Next.js + React + TypeScript | App principal: navegacion, mapas, filtros, busqueda, estados compartibles, SEO y UI de producto |
| UI | Tailwind CSS + shadcn/ui + Radix primitives | Interfaz limpia, consistente, accesible y facil de modificar |
| Mapas | MapLibre GL JS + PMTiles | Mapas interactivos, capas territoriales y overlays estaticos de bajo costo |
| Graficos | Apache ECharts + Observable Plot | Rankings, barras, lineas, comparadores, distribuciones y pequenas historias visuales |
| Backend/API | FastAPI + Python | API de indicadores, busqueda, metadatos, comparadores y endpoints para el frontend |
| Analitica local | DuckDB + Parquet | Consultas sobre datos preparados sin meter todo en una base tradicional |
| Geografia dinamica | PostgreSQL/PostGIS opcional | Solo cuando se necesiten joins espaciales, tiles dinamicos o consultas territoriales complejas |
| Pipeline de datos | Python + Polars + DuckDB + PyArrow/GeoPandas segun necesidad | Convertir CSV/DBF/SPSS/STATA a datos curados, agregados y publicables |
| Desarrollo local | Docker Compose + pnpm + uv | Reproducibilidad para web, API, base y procesos de datos |
| Testing | Playwright + tests API | Verificar experiencia real en navegador y endpoints criticos |

## Por que esta decision

La data descargada es grande: 17.07 GB y 1,862 archivos. No conviene mandar data cruda al navegador ni construir un backend que intente responder cualquier consulta posible desde el primer dia.

La estrategia correcta es preparar datos curados:

- indicadores agregados;
- tablas limpias por tema;
- metadatos legibles;
- capas geograficas listas;
- archivos Parquet/JSON/PMTiles optimizados para la web.

El frontend debe sentirse como un producto de exploracion ciudadana, no como una consola de analista.

## Frontend

### Recomendado: Next.js + React + TypeScript

Next.js es la mejor base para la app publica porque ofrece routing, layouts, server/client components, metadata, manejo de datos y despliegue de producto. La documentacion actual del App Router indica que usa el router basado en archivos y capacidades modernas de React como Server Components y Suspense.

Ventajas para este proyecto:

- rutas compartibles por tema, lugar o hallazgo;
- paginas indexables para buscadores;
- componentes React maduros para mapas y graficos;
- buena integracion con TypeScript;
- permite usar server-side rendering o paginas estaticas segun convenga;
- puede crecer hacia autenticacion, favoritos, busqueda o APIs propias si el producto lo necesita.

Uso previsto:

- `apps/web`
- Next.js App Router
- TypeScript estricto
- React components
- Tailwind CSS
- shadcn/ui para componentes base
- MapLibre GL JS
- ECharts y Observable Plot

### Rol de Observable Framework

Observable Framework sigue siendo valioso, pero no como el centro de la app final.

Uso recomendado:

- prototipos rapidos;
- reportes narrativos;
- exploracion interna;
- paginas especiales tipo "historia de datos";
- validacion de indicadores antes de pasarlos al producto principal.

Motivo: su repositorio lo define como generador estatico para data apps, dashboards y reportes, con loaders para precomputar datos. Eso encaja muy bien para prototipar y publicar historias, pero una app ciudadana con busqueda, navegacion, estado de filtros y diseño de producto necesita mas control.

### Alternativas evaluadas

| Opcion | Veredicto |
|---|---|
| Vite + React | Muy bueno para una SPA simple, pero Next da mejor base para rutas publicas, SEO y crecimiento |
| SvelteKit | Excelente framework moderno, pero React/Next tiene mejor ecosistema inmediato para shadcn/ui, MapLibre, ECharts y contratacion futura |
| Observable Framework | Gran laboratorio de datos, menos adecuado como app principal de producto |
| Astro | Bueno para contenido, menos directo para una herramienta interactiva intensiva |

## Backend

### Recomendado: FastAPI + Python

FastAPI es la mejor base del backend porque el proyecto ya esta naturalmente cerca del ecosistema Python: lectura de formatos estadisticos, normalizacion, analisis, geografia y preparacion de datos.

Ventajas:

- APIs tipadas y documentadas automaticamente con OpenAPI;
- buen rendimiento para endpoints HTTP;
- facil de combinar con DuckDB, Polars, PyArrow, GeoPandas y PostGIS;
- permite separar claramente la API del frontend;
- encaja bien con tareas de datos y scripts ya existentes.

Uso previsto:

- `apps/api`
- Python 3.12 como base conservadora;
- FastAPI;
- endpoints REST simples;
- consultas DuckDB sobre Parquet curado;
- cache de respuestas frecuentes;
- validacion con Pydantic.

Endpoints iniciales sugeridos:

- `GET /health`
- `GET /catalogo`
- `GET /temas`
- `GET /lugares`
- `GET /indicadores`
- `GET /indicadores/{id}`
- `GET /comparar?indicador=...&ubigeos=...`
- `GET /ranking?indicador=...&nivel=departamento`
- `GET /fuentes/{id}`

### Que no debe hacer el backend al inicio

- No servir los 17 GB crudos directamente al usuario.
- No intentar soportar consultas arbitrarias sobre todos los archivos originales.
- No reemplazar el trabajo de curacion con una API generica.
- No mezclar logica pesada de datos dentro de Next.js si ya se necesita Python.

## Datos

### Recomendado: DuckDB + Parquet

DuckDB es adecuado como motor analitico porque puede consultar Parquet directamente, y Parquet es un formato columnar eficiente para datos curados.

Uso:

- convertir fuentes originales a Parquet curado;
- generar agregados por territorio, tema y periodo;
- consultar esos agregados desde FastAPI;
- producir JSON liviano para vistas muy usadas;
- mantener una base reproducible sin cargar todo en PostgreSQL.

### PostGIS: opcional, no obligatorio al inicio

PostGIS debe entrar si aparecen necesidades espaciales dinamicas:

- joins espaciales en servidor;
- busqueda por geometria;
- generacion de tiles dinamicos;
- consultas territoriales complejas;
- administracion de limites geograficos y geometria versionada.

Si los mapas iniciales son agregados por departamento/provincia/distrito, PMTiles o GeoJSON simplificado pueden ser suficientes.

### PMTiles para mapas

PMTiles conviene cuando se quiere servir capas de mapa como archivos estaticos. La documentacion de Protomaps lo presenta como un archivo unico para piramides de tiles que puede hospedarse en almacenamiento compatible con HTTP Range Requests.

Uso:

- capas territoriales de Peru;
- overlays de indicadores agregados;
- mapas con bajo costo operativo;
- publicacion estatica en CDN.

Si luego se necesitan tiles dinamicos desde PostGIS, evaluar Martin como servidor de tiles.

## Entorno local recomendado

Estructura sugerida:

```text
apps/
  web/                 # Next.js + React + TypeScript
  api/                 # FastAPI
packages/
  ui/                  # componentes compartidos si crece el producto
  config/              # eslint, prettier, tsconfig
data/
  raw/                 # referencia o enlace a inei_catalogo_base_datos_2026
  processed/           # Parquet/JSON curados
  tiles/               # PMTiles/MBTiles generados
herramientas/
  descargar_catalogo_inei_2026.mjs
  analizar_geografia_inei_2026.py
  preparar_datos/      # futuros scripts ETL
infra/
  compose.yaml
docs/
  arquitectura/
```

Servicios en Docker Compose:

```text
web       -> Next.js
api       -> FastAPI
postgres  -> PostgreSQL/PostGIS opcional
tiles     -> Martin opcional, solo si hay tiles dinamicos
```

Herramientas:

- pnpm para el workspace JavaScript/TypeScript.
- uv para dependencias Python y scripts de datos.
- Docker Compose para levantar servicios juntos.
- Playwright para verificar que mapas, graficos y flujos cargan en navegador real.

## Camino recomendado de implementacion

### Fase 1: MVP publico rapido

- Crear `apps/web` con Next.js.
- Disenar una primera experiencia con mapa, rankings y tarjetas.
- Generar 3 a 5 datasets curados desde la data ya descargada.
- Publicar JSON/Parquet livianos y una capa PMTiles o GeoJSON.
- Usar FastAPI solo si ya se necesita busqueda o endpoints dinamicos.

### Fase 2: API de exploracion

- Crear `apps/api` con FastAPI.
- Agregar DuckDB sobre Parquet curado.
- Implementar endpoints de indicadores, lugares, rankings y comparaciones.
- Agregar cache para indicadores frecuentes.
- Mantener documentacion OpenAPI.

### Fase 3: Geografia avanzada

- Agregar PostGIS si hay consultas espaciales dinamicas.
- Generar o servir tiles con Martin si PMTiles estaticos no alcanzan.
- Versionar limites territoriales y metadatos.

### Fase 4: Producto maduro

- Busqueda semantica o asistente explicativo.
- Favoritos o vistas compartibles.
- Historias editoriales.
- Validacion metodologica por indicador.
- Panel interno con Metabase/Rill/Datasette para el equipo.

## Decision practica

Empezar con:

```text
Next.js + React + TypeScript
Tailwind CSS + shadcn/ui
MapLibre GL JS
Apache ECharts + Observable Plot
FastAPI
DuckDB + Parquet
PMTiles para mapas estaticos
Docker Compose
pnpm + uv
Playwright
```

No empezar con Superset, Metabase o Kepler.gl como producto final. Esas herramientas ayudan a explorar, pero la interfaz publica debe estar disenada alrededor de curiosidad, preguntas simples, mapas claros y graficos explicables.

## Fuentes oficiales revisadas

- Next.js App Router: https://nextjs.org/docs/app
- React con TypeScript: https://react.dev/learn/typescript
- Vite: https://vite.dev/guide/
- SvelteKit: https://svelte.dev/docs/kit/introduction
- Observable Framework: https://github.com/observablehq/framework
- FastAPI: https://fastapi.tiangolo.com/
- DuckDB y Parquet: https://duckdb.org/docs/current/data/parquet/overview.html
- PostGIS: https://postgis.net/docs/reference.html
- MapLibre GL JS: https://maplibre.org/projects/gl-js/
- PMTiles: https://docs.protomaps.com/pmtiles/
- PMTiles con MapLibre: https://docs.protomaps.com/pmtiles/maplibre
- Martin Tile Server: https://maplibre.org/martin/
- Polars: https://docs.pola.rs/
- Docker Compose: https://docs.docker.com/compose
- pnpm: https://pnpm.io/
- uv: https://docs.astral.sh/uv/
- Playwright: https://playwright.dev/
- shadcn/ui: https://ui.shadcn.com/docs
- Tailwind CSS: https://tailwindcss.com/docs/installation/using-vite
- Radix Primitives: https://www.radix-ui.com/primitives/docs/overview/introduction
