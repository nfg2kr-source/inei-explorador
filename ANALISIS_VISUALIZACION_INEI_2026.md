# Analisis de visualizacion para datos INEI 2026

Este documento resume dos cosas:

1. Que datasets descargados caen bien en mapas, verificado contra cabeceras/metadatos reales.
2. Que herramientas open source/forkeables convienen para convertir la data en una experiencia interactiva moderna y limpia para usuario general.

Fuentes locales principales:

- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_estudios.csv`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_estudios.json`
- `inei_catalogo_base_datos_2026/manifiestos/analisis_geografico_modulos.json`
- `inei_catalogo_base_datos_2026/manifiestos/verificacion_cobertura_total.json`

## Resultado verificado: aptitud para mapas

Se revisaron 529 modulos de datos descargados, agrupados en 51 estudios.

| Clasificacion | Modulos | Estudios | Lectura practica |
|---|---:|---:|---|
| Buen candidato para mapa | 417 | 47 | Tiene campos geograficos claros como `UBIGEO`, `CCDD`, `CCPP`, `CCDI`, `Departamento`, `Provincia` o `Distrito`. |
| Mapa limitado | 65 | 3 | Tiene campos amplios como `AREA`, `REGION` o un campo parcial; conviene usar ranking/comparador antes que mapa. |
| No verificable para mapa directo | 47 | 1 | No se detecto ubicacion usable en cabeceras/metadatos inspeccionados. |

### Buenos candidatos para mapa

Estos estudios tienen evidencia territorial suficiente para mapas por departamento, provincia o distrito, aunque cada indicador debe agregarse y validarse antes de publicarse:

- Censo de Infraestructura Educativa
- Censo Nacional Agropecuario - CENAGRO
- CENAGRO - Hojas de Informacion Complementaria
- Censo Nacional de Comisarias
- Censo Nacional de Mercados de Abastos - CENAMA
- Censo Nacional de Poblacion Penitenciaria 2016
- Condiciones de Vida y Pobreza - ENAHO
- Directorio Nacional de Municipalidades de Centros Poblados - RENAMU
- Encuesta Habilidades al Trabajo en el Peru
- Encuestas a establecimientos de salud: ENESA, ENCRED y similares
- Encuesta de Micro y Pequena Empresa - EMYPE
- Encuesta de Opinion sobre Impacto del COVID-19 en Empresas
- Encuesta de Prevalencia y Riesgo de Transmision de Tuberculosis
- Encuesta Demografica y de Salud Familiar - ENDES
- Encuesta dirigida a la poblacion venezolana residente en el pais - ENPOVE
- Encuesta Economica Anual - EEA
- Encuesta Nacional a Egresados Universitarios y Universidades
- Encuesta Nacional Agropecuaria
- Encuesta Nacional Continua - ENCO
- Encuesta Nacional de Empresas
- Encuesta Nacional de Hogares - mediciones antropometricas
- Encuesta Nacional de Hogares dirigida a poblacion venezolana
- Encuesta Nacional de Innovacion en Industria Manufacturera
- Encuesta Nacional de Lectura
- Encuesta Nacional de Presupuestos Familiares - ENAPREF
- Encuesta Nacional de Programas Presupuestales - ENAPRES
- Encuesta Nacional de Satisfaccion de Usuarios en Salud - ENSUSALUD
- Encuesta Nacional de Uso del Tiempo - ENUT
- Encuesta Nacional Especializada de Trabajo Infantil
- Encuesta Nacional Especializada sobre Discapacidad - ENEDIS
- Encuesta Nacional Especializada sobre Victimizacion
- Encuesta Nacional Especializada sobre Victimizacion a Empresas
- Encuesta Nacional sobre Relaciones Sociales - ENARES
- Encuesta para medir composicion nutricional de alimentos consumidos
- Encuesta Provincial a Hogares Rurales
- EPEN Departamentos
- II Censo Nacional Universitario
- Pobreza Multidimensional
- Primera Encuesta Virtual para Personas LGBTI en el Peru
- Registro Nacional de Denuncias de Delitos y Faltas
- Registro Nacional de Municipalidades - RENAMU
- V Censo Nacional Economico - VCENEC

Visualizadores recomendados para este grupo:

- Mapa coropletico por departamento/provincia/distrito.
- Ranking lateral sincronizado con el mapa.
- Tarjeta de lugar: "que destaca aqui", "comparado con promedio nacional", "advertencia de lectura".
- Selector simple por tema, ano y grupo.
- Pequenas historias automaticas: mayor brecha, mayor cambio, top 5, bottom 5.

### Mapa limitado

| Estudio | Evidencia detectada | Mejor visualizacion |
|---|---|---|
| EPEN Ciudades 2025 | `AREA` | Ranking de ciudades, barras horizontales, comparador ciudad vs promedio. |
| EPEN Lima Metropolitana y Callao 2026 | `REGION` | Comparador por zona/segmento, lineas trimestrales, tarjetas de cambios. |
| Vulnerabilidad economica a la pobreza monetaria 2018 | campo parcial `provi` en parte de los modulos | Ranking, dot plot, distribucion, scatter de vulnerabilidad vs otro indicador. |

Para estos, el mapa puede inducir a error si se presenta como cobertura territorial completa. Conviene usar visualizaciones comparativas simples.

### No verificable para mapa directo

| Estudio | Motivo | Mejor visualizacion |
|---|---|---|
| Mapa de Pobreza 2018 | Los modulos descargados vienen como paquetes internos no legibles directamente por el escaneo de cabeceras; no se verifico campo geografico directo. | Primero extraer/normalizar el paquete; mientras tanto usar ficha documental, tabla exploratoria o narrativa explicativa. |

## Que herramienta conviene segun el objetivo

La necesidad real no es solo "hacer dashboards". Para usuario general, conviene una experiencia tipo sitio editorial interactivo: tarjetas, mapas simples, rankings, comparadores y explicaciones cortas.

### Recomendacion principal

Usar una app web propia basada en:

- **Observable Framework** para el sitio estatico de datos.
- **MapLibre GL JS** para mapas.
- **Apache ECharts** u **Observable Plot/Vega-Lite** para graficos simples.
- **DuckDB/Parquet** como capa analitica local.
- Opcional: **Datasette** como explorador avanzado/API para tablas curadas.

Esta combinacion permite una experiencia publica limpia, sin que el usuario vea conceptos tecnicos como modulos, formatos estadisticos o consultas SQL.

## Herramientas open source/forkeables revisadas

### Observable Framework

Sitio: https://observablehq.com/framework/  
Codigo: https://github.com/observablehq/framework

Observable Framework es un generador estatico open source para apps de datos, dashboards y reportes. Su README indica que combina JavaScript en frontend con cualquier lenguaje en backend y permite precomputar datos al construir el sitio.

Encaje para este proyecto:

- Muy bueno para una experiencia publica tipo "Peru en datos".
- Permite paginas narrativas, graficos, mapas y textos explicativos.
- Puede usar datos preprocesados en CSV/JSON/Parquet.
- Publica como sitio estatico, facil de desplegar.

Limitacion:

- No es un BI listo para usuarios no tecnicos que creen graficos; requiere construir las vistas.

Veredicto: **mejor base para la experiencia final generalista**.

### MapLibre GL JS

Sitio: https://maplibre.org/projects/gl-js/  
Codigo: https://github.com/maplibre/maplibre-gl-js

MapLibre GL JS es una libreria TypeScript open source para mapas web interactivos acelerados por GPU. La documentacion oficial destaca mapas vectoriales, estilo declarativo, expresiones basadas en datos y extensibilidad.

Encaje para este proyecto:

- Ideal para mapas coropleticos por departamento/provincia/distrito.
- Buena base para interacciones modernas: hover, click, filtros, capas.
- No impone estilo de dashboard.

Limitacion:

- Es libreria, no aplicacion completa. Hay que construir interfaz y preparar GeoJSON/vector tiles.

Veredicto: **mejor motor de mapa para una app propia**.

### Kepler.gl

Sitio/codigo: https://github.com/keplergl/kepler.gl

Kepler.gl se describe como herramienta open source de analisis geoespacial para datasets grandes. El repositorio indica licencia MIT y que puede renderizar millones de puntos; tambien puede embeberse como componente React.

Encaje para este proyecto:

- Muy bueno para prototipar mapas rapidamente.
- Util para explorar capas territoriales, puntos o agregaciones.
- Se puede forkear y precargar datasets.

Limitacion:

- La interfaz esta pensada para exploracion geoespacial avanzada. Para usuario general puede sentirse demasiado herramienta.
- Mejor como laboratorio interno o "modo explorador avanzado", no como home principal.

Veredicto: **excelente prototipo de mapas; no lo usaria como experiencia principal sin simplificarlo mucho**.

### Datasette

Sitio: https://datasette.io/  
Codigo: https://github.com/simonw/datasette

Datasette se define como herramienta open source para explorar y publicar datos como sitio interactivo y API. Esta orientado a periodistas de datos, gobiernos locales, investigadores, archivistas y usuarios que quieren publicar datos estructurados.

Encaje para este proyecto:

- Muy util para publicar tablas curadas y dar API.
- Bueno para busqueda, filtros, descargas y transparencia.
- Puede ser la capa "ver datos fuente" detras de una app mas amigable.

Limitacion:

- La experiencia base es mas de explorador/tablas que de historias visuales.
- Para usuario general, conviene ponerlo detras de vistas narrativas.

Veredicto: **muy bueno como backend publico/API ligera, no como interfaz principal de curiosidades**.

### Evidence

Sitio: https://evidence.dev/  
Docs de fuentes: https://docs.evidence.studio/core-concepts/data-sources

Evidence se presenta como BI-as-code construido sobre fundamentos open source. Sus docs indican soporte para fuentes como bases de datos, CSV y Parquet, y extraccion a formato rapido para reportes.

Encaje para este proyecto:

- Bueno para paginas explicativas con SQL, texto y graficos.
- Encaja con reportes tematicos: empleo, pobreza, salud, municipalidades.
- Mas limpio que un dashboard tradicional.

Limitacion:

- Menos flexible que una app propia si se quiere feed de curiosidades, mapas altamente personalizados o interacciones tipo producto.

Veredicto: **muy buen candidato para reportes narrativos rapidos**.

### Rill

Sitio/docs: https://docs.rilldata.com/

Rill se presenta como toolkit local para pipelines analiticos, modelos SQL/YAML, capa de metricas y dashboards interactivos. La documentacion indica que es open source y que el modo local puede usar DuckDB.

Encaje para este proyecto:

- Bueno para convertir datos ya normalizados en dashboards rapidos.
- Util para vistas internas o demo stakeholder.
- Buen performance con datos analiticos preparados.

Limitacion:

- Sigue siendo dashboard/metric layer; para usuario curioso puede sentirse mas "BI" que "explorador editorial".

Veredicto: **bueno para prototipos y paneles internos, no primera opcion para publico general**.

### Metabase

Sitio: https://www.metabase.com/

Metabase se presenta como BI open source; la pagina oficial destaca despliegue self-hosted, query builder visual, dashboards interactivos y conexion a multiples fuentes.

Encaje para este proyecto:

- Muy rapido para que no-tecnicos internos exploren datos.
- Bueno para crear preguntas, filtros y dashboards sin programar.
- Puede servir como backoffice editorial para encontrar historias.

Limitacion:

- Para publico general, su UI sigue siendo de BI. Puede producir dashboards correctos, pero no una experiencia de curiosidades.

Veredicto: **bueno como herramienta interna de exploracion; no ideal como producto publico principal**.

### Apache Superset

Sitio: https://superset.apache.org/  
Codigo: https://github.com/apache/superset

Superset se define como plataforma moderna open source de exploracion y visualizacion. La documentacion oficial menciona constructor no-code, SQL IDE y graficos geoespaciales detallados.

Encaje para este proyecto:

- Potente para analistas, SQL y muchos tipos de visualizacion.
- Sirve si se quiere administrar muchos dashboards y usuarios.
- Tiene capacidades geoespaciales.

Limitacion:

- Demasiado orientado a analistas para el usuario general.
- Requiere curadoria fuerte para que no parezca una herramienta institucional pesada.

Veredicto: **potente, pero menos alineado con una experiencia limpia y curiosa**.

### Apache ECharts

Sitio: https://echarts.apache.org/

Apache ECharts es una libreria JavaScript open source con mas de 20 tipos de graficos y componentes combinables. La pagina oficial destaca render Canvas/SVG, responsive design y accesibilidad.

Encaje para este proyecto:

- Muy buena para barras, lineas, rankings, scatter, small multiples y graficos responsivos.
- Estetica moderna con poco esfuerzo.
- Facil de integrar en una app propia.

Limitacion:

- Es libreria, no producto completo.

Veredicto: **mejor opcion de graficos generales si se construye app propia**.

### Vega-Lite / Observable Plot

Vega-Lite: https://vega.github.io/vega-lite/  
Observable Plot: https://observablehq.com/plot/

Vega-Lite es una gramatica declarativa de graficos interactivos. Observable Plot es una libreria JavaScript orientada a visualizacion exploratoria tabular.

Encaje para este proyecto:

- Muy buenas para prototipar graficos claros y reproducibles.
- Funcionan bien con Observable Framework.
- Buenas para barras, lineas, scatter, facetas y pequenas multiples.

Limitacion:

- Para interacciones altamente personalizadas, ECharts o D3 dan mas control.

Veredicto: **muy buenas para graficos declarativos dentro de Observable Framework**.

### DuckDB / DuckDB-Wasm

Sitio: https://duckdb.org/

DuckDB es una base analitica open source MIT que corre localmente, en servidor e incluso en navegador. La documentacion oficial destaca que puede consultar fuentes como Parquet, CSV, JSON y formatos geoespaciales; DuckDB-Wasm permite consultas en navegador.

Encaje para este proyecto:

- Ideal para convertir los ZIP/CSV/SPSS/STATA a tablas analiticas.
- Muy bueno para producir agregados por region, tema y ano.
- DuckDB-Wasm puede habilitar exploracion local sin servidor si los datos se publican como Parquet.

Limitacion:

- No es visualizador por si solo; es la capa de consulta.

Veredicto: **mejor columna vertebral para preparar y servir datos limpios**.

## Arquitectura recomendada

Para el objetivo declarado, no recomiendo partir con Superset/Metabase como producto final. Son utiles, pero se sienten como dashboards. Para usuario general conviene una app editorial.

Arquitectura propuesta:

```text
datos descargados
  -> extraccion y normalizacion
  -> DuckDB / Parquet
  -> tablas agregadas por tema y territorio
  -> Observable Framework
      -> MapLibre para mapas
      -> ECharts/Observable Plot para barras, rankings, lineas y scatter
      -> tarjetas narrativas de curiosidades
  -> Datasette opcional para "ver datos fuente"
```

## Prototipos sugeridos

### Prototipo 1: Mapa de curiosidades territoriales

Base:

- Observable Framework
- MapLibre GL JS
- GeoJSON de departamentos/provincias/distritos
- Datos agregados desde los 47 estudios con buena aptitud para mapa

Pantallas:

- Mapa del Peru
- Ranking lateral
- Tarjeta al seleccionar lugar
- Selector de tema
- Frases tipo "dato llamativo"

### Prototipo 2: Explorador no mapa

Base:

- Observable Framework
- ECharts u Observable Plot

Para:

- EPEN Ciudades
- EPEN Lima Metropolitana y Callao
- Vulnerabilidad economica
- Cualquier dataset donde mapa pueda confundir

Vistas:

- barras horizontales
- dot plots
- comparador "elige ciudad/zona"
- series de tiempo
- tarjetas top/bottom

### Prototipo 3: Backoffice de exploracion

Base:

- Metabase o Rill
- DuckDB/Postgres como fuente

Uso:

- encontrar historias
- validar indicadores
- generar agregados
- revisar outliers antes de publicarlos

No deberia ser el producto publico final, sino una herramienta de trabajo.

## Decision recomendada

Para una experiencia moderna, limpia y generalista:

1. **Construir el producto publico con Observable Framework + MapLibre + ECharts/Observable Plot.**
2. **Usar DuckDB/Parquet como capa de datos preparada.**
3. **Usar Kepler.gl solo para prototipar mapas rapidamente.**
4. **Usar Datasette como explorador/API de datos curados.**
5. **Usar Metabase/Rill/Superset solo como herramientas internas o demos, no como interfaz principal para publico general.**

La razon: el usuario general no quiere "armar dashboards"; quiere descubrir algo. La interfaz debe empezar con preguntas, mapas simples, rankings y tarjetas, no con tablas ni constructores de consultas.
