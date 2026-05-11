# Herramientas recomendadas para visualizacion interactiva

Fecha: 2026-05-11

Este documento separa las herramientas open source/web recomendadas para convertir la data INEI descargada en una experiencia interactiva moderna, limpia y orientada a usuario general.

## Decision resumida

Para el producto publico conviene usar una interfaz propia, no una herramienta BI cruda. La combinacion recomendada es:

- **MapLibre GL JS** para mapas interactivos.
- **Apache ECharts** y/o **Observable Plot** para graficos claros.
- **DuckDB + Parquet** como capa de datos analitica preparada.
- **PMTiles** para mapas servidos como archivos estaticos cuando sea posible.
- **Observable Framework** como laboratorio de prototipos e historias de datos.
- **Datasette** como explorador/API de tablas curadas.
- **Kepler.gl** como prototipador rapido de mapas, no como interfaz final.

Metabase, Rill y Superset sirven mejor como herramientas internas de exploracion, no como la experiencia principal para publico general.

## Herramientas principales

| Herramienta | Rol recomendado | Por que sirve | Riesgo |
|---|---|---|---|
| Observable Framework | Prototipos, reportes e historias de datos | Genera sitios estaticos de datos con graficos interactivos y loaders que pueden usar varios lenguajes | Menos flexible como app publica completa con busqueda, navegacion compleja y producto propio |
| MapLibre GL JS | Motor de mapas del producto | Libreria TypeScript open source para mapas web interactivos con WebGL y tiles vectoriales | Requiere preparar bien capas, estilos y datos geograficos |
| Apache ECharts | Graficos interactivos de alto nivel | Bueno para barras, lineas, rankings, scatter, tooltips y dashboards ligeros | Puede sentirse generico si no se disena una UI propia |
| Observable Plot | Graficos declarativos y exploratorios | Muy bueno para graficos tabulares claros y rapidos | Menos orientado a dashboards complejos que ECharts |
| DuckDB | Consultas analiticas y preparacion de datos | Puede consultar Parquet/CSV directamente y funciona bien para analisis local o backend ligero | No reemplaza una base transaccional si luego hay usuarios, sesiones o edicion |
| Parquet | Formato de datos curados | Columnar, compacto y conveniente para consultas analiticas | No es ideal para edicion fila por fila |
| PMTiles | Mapas como archivo estatico | Permite servir tiles desde un solo archivo usando HTTP Range Requests | Es de solo lectura; para datos muy dinamicos se necesita base espacial |
| Datasette | Explorador/API de tablas curadas | Publica datos estructurados como sitio interactivo y API | No deberia ser la UI principal para publico general |
| Kepler.gl | Prototipos geoespaciales | Permite explorar rapidamente datasets geograficos grandes | La interfaz es mas de analista que de ciudadano curioso |

## Herramientas internas o secundarias

| Herramienta | Uso recomendado | Motivo |
|---|---|---|
| Metabase | Backoffice de exploracion | Bueno para preguntas internas, filtros y graficos rapidos |
| Rill | Prototipos de metricas y dashboards | Interesante si se quieren dashboards internos sobre DuckDB/modelos SQL |
| Apache Superset | BI interno mas pesado | Potente, pero demasiado especializado para el usuario general |
| Evidence | Reportes narrativos con SQL | Util para informes, menos para una app exploratoria libre |

## Como se conectan

```text
data INEI descargada
  -> limpieza y normalizacion
  -> Parquet / JSON / GeoJSON / PMTiles
  -> frontend publico
      -> MapLibre para mapas
      -> ECharts u Observable Plot para graficos
      -> tarjetas, rankings, filtros simples y comparadores
  -> Datasette opcional para ver tablas curadas
  -> BI interno opcional para exploracion del equipo
```

## Reglas de uso para este proyecto

- No publicar al usuario general una interfaz tipo BI como producto final.
- No exponer la data cruda completa como primera experiencia.
- Construir indicadores, preguntas, mapas, rankings y explicaciones cortas.
- Mantener una ruta para ver la fuente y metodologia cuando sea necesario.
- Usar mapas solo donde la data tenga campos territoriales verificados.
- Para datos no territoriales, preferir rankings, comparadores, series de tiempo, distribuciones y tarjetas explicativas.

## Fuentes revisadas

- Observable Framework: https://github.com/observablehq/framework
- MapLibre GL JS: https://maplibre.org/projects/gl-js/
- Apache ECharts: https://echarts.apache.org/en/index.html
- Observable Plot: https://github.com/observablehq/plot
- DuckDB Parquet: https://duckdb.org/docs/current/data/parquet/overview.html
- PMTiles: https://docs.protomaps.com/pmtiles/
- PMTiles con MapLibre: https://docs.protomaps.com/pmtiles/maplibre
- Datasette: https://datasette.io/
- Kepler.gl: https://github.com/keplergl/kepler.gl
- Metabase: https://www.metabase.com/
- Rill: https://docs.rilldata.com/
- Apache Superset: https://superset.apache.org/
