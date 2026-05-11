# Bitacora

Timeline de avances del proyecto INEI. Este archivo registra que se logro, como se logro, que archivos quedaron afectados y que decisiones tecnicas se tomaron para poder reconstruir la historia completa del proyecto.

## Motivacion

La motivacion central de este proyecto es facilitar el acceso a la informacion publica para personas comunes, de modo que puedan explorar, entender y cuestionar como funciona su pais sin necesitar formacion tecnica especializada.

Tambien busca mostrar a los jovenes que la inteligencia artificial puede hacer viables proyectos muy grandes, de esos que antes hubieran requerido un equipo enorme de personas para recopilar, ordenar, analizar y convertir datos publicos en una experiencia util. La idea de fondo es que ahora este tipo de trabajo esta mucho mas cerca de cualquiera que tenga curiosidad, criterio y voluntad de construir.

## 2026-05-11

### 01. Exploracion inicial del catalogo INEI

Se inicio la exploracion del Catalogo de Base de Datos 2026 publicado por INEI en gob.pe y en el catalogo interactivo de INEI.

Como se logro: se uso el navegador integrado para abrir la pagina publica, revisar el catalogo interactivo y extraer enlaces a archivos descargables, enlaces cortos, documentos y portales externos relacionados.

Archivos y rutas generadas:

- `inei_catalogo_base_datos_2026/manifiestos/urls_catalogo_interactivo.txt`
- `inei_catalogo_base_datos_2026/manifiestos/urls_posibles_datos.txt`
- `inei_catalogo_base_datos_2026/manifiestos/urls_cortas_catalogo.txt`
- `inei_catalogo_base_datos_2026/manifiestos/urls_cortas_resueltas.csv`
- `inei_catalogo_base_datos_2026/manifiestos/links_extraidos_navegador.json`
- `inei_catalogo_base_datos_2026/manifiestos/links_extraidos_navegador.jsonl`
- `inei_catalogo_base_datos_2026/manifiestos/targets_microdatos_browser.json`
- `inei_catalogo_base_datos_2026/manifiestos/targets_microdatos_browser_ordered.json`
- `inei_catalogo_base_datos_2026/manifiestos/urls_archivos_extraidos_navegador.txt`
- `inei_catalogo_base_datos_2026/manifiestos/urls_archivos_directos_embebidos_catalogo.txt`
- `inei_catalogo_base_datos_2026/manifiestos/urls_archivos_directos_y_pdfs_pagina.txt`
- `inei_catalogo_base_datos_2026/manifiestos/debug_post.html`

Decision tecnica: separar enlaces finitos descargables de portales interactivos o externos, porque el objetivo era guardar archivos publicos concretos en el proyecto y no capturas incompletas de sistemas web.

### 02. Construccion del descargador reproducible

Se creo una herramienta local para descargar de forma organizada la data publica detectada.

Como se logro: se implemento un script Node.js que toma URLs extraidas del catalogo, resuelve enlaces, descarga archivos finitos, clasifica por tipo y genera manifiestos de resultado.

Archivo principal:

- `herramientas/descargar_catalogo_inei_2026.mjs`

Salidas principales:

- `inei_catalogo_base_datos_2026/descargas/`
- `inei_catalogo_base_datos_2026/manifiestos/descargas_archivos.jsonl`
- `inei_catalogo_base_datos_2026/manifiestos/descargas_directas_catalogo.jsonl`
- `inei_catalogo_base_datos_2026/manifiestos/resumen_descargas.json`
- `inei_catalogo_base_datos_2026/manifiestos/resumen_descargas_directas_catalogo.json`
- `inei_catalogo_base_datos_2026/manifiestos/descarga_stdout.log`
- `inei_catalogo_base_datos_2026/manifiestos/descarga_stderr.log`

Decision tecnica: conservar los manifiestos junto a las descargas para que cualquier conteo, faltante o validacion pueda rastrearse sin depender de memoria conversacional.

### 03. Descarga y verificacion de cobertura publica

Se descargo la data publica finita disponible desde la pagina gob.pe y el catalogo interactivo INEI Base de Datos 2026.

Resultado verificado:

- 1,878 URLs unicas descargables detectadas.
- 1,862 archivos descargados.
- 17.07 GB descargados.
- 16 enlaces confirmados como HTTP 404.
- 0 firmas invalidas detectadas.
- 32 enlaces interactivos o externos quedaron fuera por no ser descargas finitas directas.

Tipos y volumen descargado:

| Categoria | Archivos | GB |
|---|---:|---:|
| datos/CSV | 256 | 1.242 |
| datos/DBF | 280 | 1.182 |
| datos/SPSS | 523 | 2.855 |
| datos/STATA | 249 | 9.950 |
| documentos/DocumentosZIP | 453 | 1.220 |
| documentos/Excel | 2 | 0.002 |
| documentos/PDF | 34 | 0.386 |
| documentos/RAR | 1 | 0.035 |
| documentos/ZIP | 8 | 0.132 |
| otros/DOCUMENTOSMETODOLOGICOS | 11 | 0.046 |
| otros/FICHATECNICA | 45 | 0.021 |

Archivos de verificacion:

- `inei_catalogo_base_datos_2026/manifiestos/verificacion_cobertura_total.json`
- `inei_catalogo_base_datos_2026/manifiestos/resumen_final_validado.json`
- `inei_catalogo_base_datos_2026/manifiestos/fallidos_confirmados_404.json`
- `inei_catalogo_base_datos_2026/manifiestos/enlaces_portales_interactivos_no_descargados.txt`

Decision tecnica: registrar los 404 como faltantes confirmados, no como errores pendientes, porque el servidor publico respondio que esos recursos no estaban disponibles al momento de la verificacion.

### 04. Documento de contexto de datos

Se creo un documento de contexto para explicar claramente que data existe en el proyecto, donde esta ubicada y como navegarla.

Como se logro: se consolidaron los resultados de descarga, categorias, rutas y manifiestos en un Markdown de referencia para futuras tareas.

Archivo creado:

- `CONTEXTO_DATOS_INEI_2026.md`

Contenido principal:

- resumen de cobertura;
- ubicacion principal de la data;
- explicacion de cada carpeta;
- conteo por categoria;
- instrucciones para navegar los datos;
- manifiestos importantes;
- limitaciones verificadas;
- herramienta de descarga;
- uso recomendado de la data.

Decision tecnica: documentar primero el inventario bruto antes de construir visualizaciones, para evitar basar decisiones de producto en suposiciones.

### 05. Identificacion de faltantes y tipos de datos

Se respondio la necesidad de listar faltantes y entender que tipos de dato se tenian disponibles.

Como se logro: se usaron los manifiestos de verificacion para separar archivos descargados, faltantes 404, enlaces no finitos y formatos disponibles.

Archivos usados como fuente:

- `inei_catalogo_base_datos_2026/manifiestos/fallidos_confirmados_404.json`
- `inei_catalogo_base_datos_2026/manifiestos/verificacion_cobertura_total.json`
- `CONTEXTO_DATOS_INEI_2026.md`

Resultado conceptual: el proyecto contiene tablas de datos en CSV, DBF, SPSS y STATA, ademas de documentos metodologicos, fichas tecnicas, PDFs, Excel, ZIP y RAR.

Decision tecnica: tratar los datos tabulares como la base para analisis y visualizacion, y los documentos/fichas como soporte para interpretar variables, metodologia y advertencias.

### 06. Cambio de enfoque hacia usuario general

Se ajusto la orientacion del producto despues de definir que la experiencia no debe ser para especialistas, sino para una persona curiosa que quiere explorar hallazgos utiles, llamativos o discutibles.

Como se logro: se paso de una idea de visualizacion tipo analitica especializada a una experiencia basada en mapas simples, rankings, tarjetas, comparadores, series y pequenas historias visuales.

Decision de producto: el usuario general no deberia empezar con tablas, constructores de consultas ni dashboards complejos. Deberia empezar con preguntas, curiosidades, filtros simples y graficos legibles.

### 07. Analisis de aptitud geografica

Se verifico, usando la data local descargada, que estudios caen bien en mapa y cuales no.

Como se logro: se creo un script Python que inspecciona cabeceras y metadatos reales de archivos CSV, DBF, SPSS y STATA sin cargar toda la data completa. Para esto se preparo un entorno local de dependencias en `.tmp_pydeps`.

Archivo principal:

- `herramientas/analizar_geografia_inei_2026.py`

Dependencias locales:

- `.tmp_pydeps/`

Salidas generadas:

- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_resumen.json`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_modulos.json`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_estudios.json`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_estudios.csv`

Resultado verificado:

- 529 modulos revisados.
- 51 estudios agrupados.
- 417 modulos y 47 estudios son buenos candidatos para mapa.
- 65 modulos y 3 estudios tienen aptitud limitada para mapa.
- 47 modulos y 1 estudio no son verificables para mapa directo con la inspeccion de cabeceras/metadatos.

Decision tecnica: clasificar por evidencia de campos territoriales reales como `UBIGEO`, `CCDD`, `CCPP`, `CCDI`, `Departamento`, `Provincia` o `Distrito`, en vez de asumir que todo podia mapearse.

### 08. Recomendaciones de visualizacion interactiva

Se creo un analisis de visualizacion para convertir la data descargada en una experiencia moderna, limpia y entendible para usuario general.

Como se logro: se combino el analisis geografico local con una revision de herramientas open source y web forkables para visualizacion interactiva.

Archivo creado:

- `ANALISIS_VISUALIZACION_INEI_2026.md`

Herramientas revisadas:

- Observable Framework
- MapLibre GL JS
- Kepler.gl
- Datasette
- Evidence
- Rill
- Metabase
- Apache Superset
- Apache ECharts
- Vega-Lite / Observable Plot
- DuckDB / DuckDB-Wasm

Decision recomendada: construir el producto publico con Observable Framework, MapLibre y ECharts/Observable Plot, usando DuckDB/Parquet como capa de datos preparada. Usar Kepler.gl para prototipos rapidos de mapas, Datasette como explorador/API de datos curados, y Metabase/Rill/Superset como herramientas internas o demos, no como interfaz final para publico general.

### 09. Reglas operativas del proyecto

Se creo el archivo de reglas del proyecto y se establecio que la bitacora debe mantenerse actualizada.

Como se logro: se agrego `AGENTS.md` en la raiz de la repo con una regla explicita sobre `BITACORA.md`.

Archivo creado:

- `AGENTS.md`

Regla establecida: cada avance relevante debe quedar registrado en `BITACORA.md` en formato de timeline, explicando que se logro, como se logro, que archivos o datos fueron afectados y que decisiones tecnicas importan para reconstruir la historia del proyecto.

### 10. Consolidacion de la bitacora historica

Se lleno esta bitacora con el historial completo del trabajo realizado hasta este punto.

Como se logro: se revisaron archivos existentes, manifiestos, scripts, documentos Markdown y conteos de verificacion para reconstruir los hitos principales sin depender de memoria incompleta.

Archivos consultados:

- `AGENTS.md`
- `CONTEXTO_DATOS_INEI_2026.md`
- `ANALISIS_VISUALIZACION_INEI_2026.md`
- `herramientas/descargar_catalogo_inei_2026.mjs`
- `herramientas/analizar_geografia_inei_2026.py`
- `inei_catalogo_base_datos_2026/manifiestos/verificacion_cobertura_total.json`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_resumen.json`

Decision tecnica: mantener el registro en orden de avance real del proyecto, desde exploracion y descarga hasta analisis de producto, para que sirva como base de seguimiento futuro.

### 11. Incorporacion de la motivacion del proyecto

Se agrego una seccion de motivacion al inicio de la bitacora para dejar claro el proposito social y educativo del trabajo.

Como se logro: se incorporo una explicacion breve sobre facilitar el acceso a informacion publica para personas comunes, ayudar a entender el funcionamiento del pais y mostrar a jovenes que la inteligencia artificial permite abordar proyectos de gran escala que antes requerian equipos muy grandes.

Archivo afectado:

- `BITACORA.md`

Decision de producto: mantener la motivacion visible junto al historial tecnico, para que las futuras decisiones de visualizacion, datos e interfaz no pierdan de vista al usuario general.

### 12. Documentacion de herramientas recomendadas y stack web

Se guardaron en Markdown las herramientas recomendadas para visualizacion interactiva y se realizo una investigacion especifica sobre el entorno frontend/backend para la herramienta web publica.

Como se logro: se revisaron fuentes oficiales de frameworks, librerias de mapas, graficos, backend, datos, despliegue y testing. Luego se separo el resultado en dos documentos: uno para herramientas de visualizacion y otro para arquitectura tecnica de lanzamiento.

Archivos creados:

- `HERRAMIENTAS_VISUALIZACION_RECOMENDADAS.md`
- `INVESTIGACION_STACK_WEB_INEI.md`

Decision tecnica: usar una arquitectura separada por responsabilidades. Para el producto publico se recomienda Next.js + React + TypeScript, Tailwind CSS + shadcn/ui, MapLibre, ECharts/Observable Plot, FastAPI, DuckDB/Parquet, PMTiles, Docker Compose, pnpm, uv y Playwright. Observable Framework queda como laboratorio de prototipos e historias de datos, no como unica base de la app final.

Decision de producto: no lanzar una herramienta BI cruda al usuario general. La experiencia debe priorizar curiosidad, mapas claros, rankings, tarjetas, comparadores y explicaciones breves sobre indicadores curados.

### 13. Investigacion de despliegue gratuito

Se analizo si el proyecto puede lanzarse en GitHub Pages u otra plataforma gratuita para mantener el caracter educativo y accesible del proyecto.

Como se logro: se revisaron limites oficiales de GitHub Pages, GitHub Releases, repositorios GitHub, Next.js static export, Cloudflare Pages, Cloudflare Workers/D1/R2, Vercel, Netlify, Render, Hugging Face Spaces y Zenodo. Luego se documento una estrategia por capas para separar frontend, datos curados y snapshots grandes.

Archivo creado:

- `INVESTIGACION_DESPLIEGUE_GRATUITO_INEI.md`

Decision tecnica: GitHub Pages es viable para un MVP estatico, pero no para servir backend, PostGIS ni los 17.07 GB de data original. La ruta recomendada es desplegar una app estatica con datos curados pequenos y publicar snapshots grandes en GitHub Releases o Zenodo. Cloudflare Pages aparece como la mejor opcion gratuita si se quiere un frontend publico mas robusto.

Decision de producto: empezar sin backend si es posible. Primero validar la experiencia ciudadana con mapas, rankings, tarjetas y comparadores precomputados; agregar API solo cuando una necesidad real lo justifique.

### 14. Investigacion de financiamiento y grants

Se investigaron herramientas, ONG, fundaciones e instituciones que podrian financiar o apoyar una web educativa de datos publicos orientada a usuarios comunes.

Como se logro: se revisaron fuentes oficiales de fondos open source, civic tech, educacion civica, tecnologia de interes publico, IA para impacto social, periodismo de datos, emprendimiento peruano y fundaciones grandes. Se clasificaron por encaje, facilidad de postulacion, estado actual y prioridad.

Archivo creado:

- `INVESTIGACION_FINANCIAMIENTO_WEB_EDUCATIVA_INEI.md`

Decision estrategica: priorizar primero fuentes de baja friccion y buen encaje, como NLnet, Open Collective/GitHub Sponsors y alianzas locales. NED, Internet Society Foundation y ProInnovate son viables si se prepara una propuesta formal y se consigue un partner adecuado. Fundaciones grandes como Ford, Open Society, Knight, Luminate o Google.org deben monitorearse, pero no son la primera via para un MVP.

Decision de producto: antes de postular a fondos grandes hay que tener una demo publica, repositorio abierto, pagina de impacto, datasets curados, metodologia clara y un presupuesto modular.

### 15. Construccion de plataforma local interactiva

Se construyo una primera plataforma local completa para explorar los datos INEI descargados, con arquitectura preparada para migrar a nube cuando exista financiamiento.

Como se logro: se creo un monorepo con frontend Next.js/React/TypeScript y backend FastAPI/Python. La API lee los manifiestos existentes, expone resumen, estudios, modulos, archivos descargados, faltantes, previsualizacion de archivos y una capa GeoJSON ADM1 de Peru. El frontend consume la API y ofrece dashboard, graficos, mapa interactivo, busqueda, filtros, detalle de estudios, lista de archivos, descargas locales y previsualizacion tabular cuando el formato lo permite.

Archivos y carpetas creadas:

- `apps/api/app/main.py`
- `apps/api/requirements.txt`
- `apps/api/Dockerfile`
- `apps/web/app/`
- `apps/web/components/`
- `apps/web/lib/`
- `apps/web/package.json`
- `apps/web/Dockerfile`
- `data/geo/peru_adm1_geoboundaries_simplified.geojson`
- `scripts/dev-local.mjs`
- `compose.yaml`
- `.env.example`
- `README.md`
- `docs/arquitectura/PLATAFORMA_LOCAL_INEI.md`

Verificacion realizada:

- `npm install`
- `npm run setup:api`
- `npm run api:check`
- `npm run web:build`
- `GET http://127.0.0.1:8000/health`
- `GET http://127.0.0.1:8000/api/summary`
- `GET http://127.0.0.1:8000/api/files/{id}/preview`
- carga de `http://127.0.0.1:3000` en navegador integrado
- prueba de busqueda de estudio, apertura de detalle y previsualizacion de archivo

Resultado local:

- Web activa en `http://127.0.0.1:3000`.
- API activa en `http://127.0.0.1:8000`.
- API docs disponibles en `http://127.0.0.1:8000/docs`.

Decision tecnica: no cargar los 17.07 GB en el navegador. La interfaz usa la API y la API lee manifiestos o archivos bajo demanda. La siguiente fase debe convertir indicadores priorizados a Parquet/DuckDB y PMTiles para despliegue cloud eficiente.

Riesgo tecnico conocido: `npm audit` reporta avisos moderados por `postcss@8.4.31`, dependencia transitiva de `next@16.2.6`. No se aplico `npm audit fix --force` porque propone un cambio mayor inadecuado. Se documenta como riesgo temporal hasta que exista una version estable de Next con dependencia corregida.

### 16. Verificacion de despliegue en GitHub

Se intento preparar el despliegue/publicacion del proyecto en GitHub usando el workflow del skill `github:yeet`.

Como se logro: se verificaron los prerequisitos locales del skill. `git` esta instalado, pero la carpeta `F:\ultback\Rec3\Inei` no esta inicializada como repositorio Git y no se encontro ningun directorio `.git` anidado. Tambien se comprobo que GitHub CLI (`gh`) no esta instalado o no esta disponible en el `PATH`, por lo que no fue posible autenticar, crear remoto, hacer push ni abrir pull request desde el workflow del skill.

Archivos afectados:

- `BITACORA.md`

Decision tecnica: no se inicializo Git ni se intento publicar por una ruta alternativa porque el skill solicitado exige `gh` autenticado y un entendimiento limpio del repositorio local antes de preparar commits, ramas, pushes o PRs. El siguiente paso es instalar y autenticar GitHub CLI, luego inicializar este directorio como repositorio Git o vincularlo a un remoto GitHub existente.

### 17. Inicializacion local de Git

Se inicializo el directorio del proyecto como repositorio Git local.

Como se logro: se ejecuto `git init -b main` en la raiz `F:\ultback\Rec3\Inei` y se configuro la identidad local del repositorio con `user.email=fng2kr@gmail.com` y `user.name=fng2kr`.

Archivos y rutas afectadas:

- `.git/`
- `BITACORA.md`

Decision tecnica: la configuracion de identidad se dejo local al repositorio para no modificar la configuracion global de Git del sistema.

### 18. Preparacion para publicacion en GitHub

Se preparo el repositorio local para su primera publicacion en GitHub usando el workflow del skill `github:yeet`.

Como se logro: se reviso el conjunto de archivos que entraria al commit con `git ls-files --others --exclude-standard`, se confirmo que los datos descargados pesados quedan excluidos por `.gitignore` y se agrego `.tmp_pydeps/` a las exclusiones para no versionar dependencias Python locales. Tambien se instalo GitHub CLI (`gh`) con `winget`, requisito del skill.

Verificacion realizada:

- `npm run api:check`
- `npm run web:build`

Archivos afectados:

- `.gitignore`
- `BITACORA.md`

Decision tecnica: publicar el codigo fuente, documentacion, manifiestos y datos curados ligeros; mantener fuera del repositorio las dependencias locales, artefactos de build, logs y descargas completas de datos.

### 19. Preparacion de acceso SSH para GitHub

Se preparo el acceso SSH local para poder publicar el repositorio en GitHub cuando la cuenta autorice la llave.

Como se logro: se genero una llave Ed25519 dedicada al proyecto en `C:\Users\Administrator\.ssh\id_ed25519_codex_inei` y se obtuvo su clave publica para agregarla en la pagina de SSH keys de GitHub. Tambien se agrego `.playwright-mcp/` a `.gitignore` porque fue una carpeta temporal generada por la prueba de navegador y no pertenece al repositorio.

Archivos y rutas afectadas:

- `C:\Users\Administrator\.ssh\id_ed25519_codex_inei`
- `C:\Users\Administrator\.ssh\id_ed25519_codex_inei.pub`
- `.gitignore`
- `BITACORA.md`

Decision tecnica: usar una llave SSH especifica para este proyecto y mantener fuera de Git los artefactos temporales del navegador automatizado.

### 20. Prueba de SSH y configuracion de remoto GitHub

Se verifico que la llave SSH del proyecto autentica correctamente contra GitHub.

Como se logro: se ejecuto una prueba SSH con la llave `id_ed25519_codex_inei`, y GitHub respondio con autenticacion exitosa para la cuenta `nfg2kr-source`. Luego se configuro `origin` como `git@github.com:nfg2kr-source/inei-explorador.git` y se dejo `core.sshCommand` apuntando a la llave dedicada para que futuros `git push` usen esa identidad.

Archivos y rutas afectadas:

- `.git/config`
- `BITACORA.md`

Decision tecnica: el repositorio local queda listo para publicar por SSH en cuanto exista el repositorio remoto vacio `nfg2kr-source/inei-explorador`. La prueba `git ls-remote` todavia devuelve `Repository not found`, lo que indica que el remoto no existe o no es accesible.

### 21. Publicacion inicial en GitHub

Se publico el repositorio del proyecto en GitHub.

Como se logro: se uso la sesion abierta en el navegador integrado para crear el repositorio publico vacio `nfg2kr-source/inei-explorador`. Luego se ejecuto `git push -u origin main` desde el repositorio local usando la llave SSH dedicada ya configurada.

Repositorio publicado:

- `https://github.com/nfg2kr-source/inei-explorador`

Archivos y rutas afectadas:

- repositorio remoto `nfg2kr-source/inei-explorador`
- rama local y remota `main`
- `BITACORA.md`

Decision tecnica: publicar la rama `main` directamente porque era el commit inicial del proyecto y el repositorio remoto estaba vacio. Se mantuvieron fuera del repo las descargas completas, dependencias locales, logs y artefactos temporales.

### 22. Diagnostico de error al crear Cloud Task

Se reviso el repositorio local por el error de Codex Desktop al intentar crear una tarea cloud: `failed to compute git diff to remote for cwd: "F:/ultback/Rec3/Inei"`.

Como se logro: se verifico que `main` rastrea correctamente `origin/main`, que `git fetch origin`, `git diff origin/main...HEAD`, `git diff origin/HEAD...HEAD` y `git ls-remote origin main` funcionan. La falla probable se encontro al probar SSH por defecto: `ssh -T git@github.com` devolvia `Permission denied (publickey)` porque la llave dedicada solo estaba configurada dentro de `.git/config` mediante `core.sshCommand`. Algunas herramientas externas al flujo normal de Git pueden ignorar esa configuracion local al calcular el diff remoto.

Correccion aplicada: se creo `C:\Users\Administrator\.ssh\config` para asociar `github.com` con la llave `C:\Users\Administrator\.ssh\id_ed25519_codex_inei`. Despues de eso, `ssh -T git@github.com` autentico como `nfg2kr-source`, `git -c core.sshCommand=ssh ls-remote --heads origin main` funciono, y el conector de GitHub mostro el repositorio `nfg2kr-source/inei-explorador` con permisos de administracion y push.

Archivos y rutas afectadas:

- `C:\Users\Administrator\.ssh\config`
- `BITACORA.md`

Decision tecnica: dejar la llave en la configuracion SSH global del usuario para que Codex Desktop y otras herramientas puedan consultar el remoto GitHub sin depender de `core.sshCommand` local del repositorio.

### 23. Ajuste de remoto para Cloud Task

Se ajusto la configuracion del remoto Git para reducir fallos al calcular diferencias contra GitHub desde Codex Desktop.

Como se logro: se cambio la URL de lectura/fetch de `origin` a HTTPS publico (`https://github.com/nfg2kr-source/inei-explorador.git`) y se mantuvo la URL de escritura/push por SSH (`git@github.com:nfg2kr-source/inei-explorador.git`). Luego se verifico que `git fetch --prune origin`, `git diff origin/main...HEAD` y `git ls-remote --heads origin main` funcionan correctamente.

Archivos y rutas afectadas:

- `.git/config`
- `BITACORA.md`

Decision tecnica: usar HTTPS para fetch porque el repositorio es publico y el calculo de diff remoto no necesita autenticacion; mantener SSH para push porque la llave dedicada ya esta autorizada en GitHub.
