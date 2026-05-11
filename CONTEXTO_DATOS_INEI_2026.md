# Contexto de datos INEI - Catalogo de Base de Datos 2026

Este repositorio contiene una descarga local de los archivos publicos enlazados desde el Catalogo de Base de Datos 2026 del Instituto Nacional de Estadistica e Informatica (INEI).

Fuentes revisadas:

- Pagina gob.pe: https://www.gob.pe/institucion/inei/informes-publicaciones/2727403-catalogo-de-base-de-datos-2026
- Catalogo interactivo INEI: https://www.inei.gob.pe/media/difusion/apps/#p=1
- Fecha de verificacion local: 2026-05-11

## Resumen de cobertura

Se detectaron 1,878 URLs unicas de archivos descargables enlazadas desde la pagina gob.pe y el catalogo interactivo.

- Archivos descargados en disco: 1,862
- Tamano total descargado: 17.07 GB
- Archivos con firma invalida: 0
- Faltantes no recuperables: 16 enlaces `DocumentosZIP` que el servidor de INEI responde como `HTTP 404`
- Portales interactivos externos no descargados como archivos finitos: 32 enlaces

La verificacion completa esta en:

- `inei_catalogo_base_datos_2026/manifiestos/verificacion_cobertura_total.json`
- `inei_catalogo_base_datos_2026/manifiestos/fallidos_confirmados_404.json`
- `inei_catalogo_base_datos_2026/manifiestos/enlaces_portales_interactivos_no_descargados.txt`

## Ubicacion principal

Toda la data esta bajo:

```text
inei_catalogo_base_datos_2026/
```

Estructura relevante:

```text
inei_catalogo_base_datos_2026/
  catalogo/
  descargas/
    datos/
      CSV/
      DBF/
      SPSS/
      STATA/
    documentos/
      DocumentosZIP/
      Excel/
      PDF/
      RAR/
      ZIP/
    otros/
      DOCUMENTOSMETODOLOGICOS/
      FICHATECNICA/
  manifiestos/
herramientas/
  descargar_catalogo_inei_2026.mjs
```

## Que contiene cada carpeta

### `catalogo/`

Contiene copias locales de la pagina fuente y del catalogo usado para extraer enlaces:

- `pagina_gob_pe.html`: HTML de la publicacion en gob.pe.
- `catalogo_interactivo.html`: HTML del visor interactivo.
- `config.js`: configuracion del visor; contiene enlaces embebidos del catalogo.
- `search_config.js`: texto extraido del catalogo por paginas.
- `catalogo_de_base_de_datos_2026.pdf`: PDF principal del catalogo.

Relevancia: esta carpeta permite auditar de donde salieron los enlaces, reconstruir la extraccion y consultar el indice original de investigaciones estadisticas.

### `descargas/datos/CSV/`

Contiene 256 ZIPs con modulos de bases de datos en CSV.

Relevancia: es el punto de partida mas conveniente para pipelines, ETL, carga a bases SQL, procesamiento con Python/R y analisis reproducible sin depender de software propietario.

### `descargas/datos/DBF/`

Contiene 280 ZIPs con modulos en DBF.

Relevancia: util para compatibilidad con herramientas heredadas, flujos GIS antiguos, FoxPro/dBase y algunos paquetes estadisticos que consumen DBF directamente.

### `descargas/datos/SPSS/`

Contiene 523 ZIPs con modulos en formato SPSS.

Relevancia: suele preservar metadatos importantes de encuesta, como etiquetas de variables, etiquetas de valores y estructura esperada por usuarios estadisticos. Es una fuente fuerte para entender semantica de variables aunque el analisis final se haga en CSV.

### `descargas/datos/STATA/`

Contiene 249 ZIPs con modulos en formato STATA.

Relevancia: util para trabajo econometrico y estadistico en Stata, R o Python. En varios casos puede conservar metadatos mejor que CSV.

### `descargas/documentos/DocumentosZIP/`

Contiene 453 ZIPs de documentacion metodologica descargada desde el sistema de microdatos.

Puede incluir, segun encuesta y modulo:

- diccionarios de datos
- cuestionarios
- manuales
- fichas tecnicas
- relaciones logicas
- documentos de imputacion
- documentos metodologicos asociados

Relevancia: esta carpeta es critica para interpretar correctamente los datos. Antes de usar un modulo para modelado o analisis, conviene ubicar su documentacion metodologica correspondiente.

### `descargas/documentos/PDF/`

Contiene 34 PDFs descargados directamente desde el catalogo y paginas asociadas.

Relevancia: incluye publicaciones, informes, fichas, documentos de resultados y referencias oficiales. Sirve para contexto conceptual, alcance muestral, definiciones y lectura de resultados agregados.

### `descargas/documentos/Excel/`

Contiene 2 archivos Excel.

Relevancia: son anexos o cuadros publicados por INEI en formato tabular. Pueden ser utiles para validaciones contra resultados oficiales agregados.

### `descargas/documentos/ZIP/`

Contiene 8 ZIPs directos enlazados desde el catalogo, distintos de los `DocumentosZIP` del sistema de microdatos.

Relevancia: suelen ser anexos estadisticos, cuadros en Excel u otros paquetes de publicacion.

### `descargas/documentos/RAR/`

Contiene 1 archivo RAR.

Relevancia: paquete de publicacion o cuadros complementarios enlazados directamente por el catalogo.

### `descargas/otros/DOCUMENTOSMETODOLOGICOS/`

Contiene 11 PDFs de documentos metodologicos que venian enlazados directamente en el catalogo.

Relevancia: documentacion puntual de encuestas o actividades estadisticas. Se separo como `otros` porque su ruta fuente no correspondia al patron descargable principal.

### `descargas/otros/FICHATECNICA/`

Contiene 45 PDFs de fichas tecnicas.

Relevancia: resume diseno, cobertura, periodo, poblacion objetivo, muestra y aspectos tecnicos de las investigaciones. Es de alta utilidad para seleccionar datasets y evitar interpretaciones fuera de alcance.

## Conteo por categoria

| Categoria | Archivos | Tamano |
|---|---:|---:|
| `datos/CSV` | 256 | 1.242 GB |
| `datos/DBF` | 280 | 1.182 GB |
| `datos/SPSS` | 523 | 2.855 GB |
| `datos/STATA` | 249 | 9.950 GB |
| `documentos/DocumentosZIP` | 453 | 1.220 GB |
| `documentos/Excel` | 2 | 0.002 GB |
| `documentos/PDF` | 34 | 0.386 GB |
| `documentos/RAR` | 1 | 0.035 GB |
| `documentos/ZIP` | 8 | 0.132 GB |
| `otros/DOCUMENTOSMETODOLOGICOS` | 11 | 0.046 GB |
| `otros/FICHATECNICA` | 45 | 0.021 GB |

## Como navegar la data

Los archivos de microdatos siguen el patron:

```text
<codigo-encuesta>-Modulo<codigo-modulo>.zip
```

Ejemplo:

```text
914-Modulo1827.zip
```

Ese patron permite relacionar el mismo modulo entre formatos distintos, por ejemplo CSV, SPSS, DBF o STATA. Para trabajo analitico, normalmente conviene:

1. Revisar la ficha tecnica y documentacion del estudio.
2. Elegir el formato de datos mas conveniente.
3. Preferir CSV para ingestion masiva o SPSS/STATA cuando se necesiten etiquetas y metadatos.
4. Usar los manifiestos para rastrear URL original, destino local y estado de descarga.

## Manifiestos importantes

- `manifiestos/urls_archivos_extraidos_navegador.txt`: 1,778 enlaces de archivos extraidos desde paginas de microdatos usando navegador.
- `manifiestos/urls_archivos_directos_y_pdfs_pagina.txt`: 100 archivos directos embebidos en el catalogo y la pagina gob.pe.
- `manifiestos/descargas_archivos.jsonl`: resultado de descarga de archivos de microdatos.
- `manifiestos/descargas_directas_catalogo.jsonl`: resultado de descarga de archivos directos del catalogo.
- `manifiestos/verificacion_cobertura_total.json`: resumen consolidado y validado.
- `manifiestos/fallidos_confirmados_404.json`: enlaces publicados por INEI pero no disponibles al momento de descarga.
- `manifiestos/enlaces_portales_interactivos_no_descargados.txt`: portales o paginas interactivas que no representan una descarga finita directa.

## Limitaciones verificadas

Hay 16 enlaces `DocumentosZIP` que el catalogo expone, pero el servidor de INEI responde `HTTP 404`. No se descargaron porque no estaban disponibles publicamente al momento de la verificacion.

Tambien existen enlaces a portales como SIRTOD, REDATAM, datosabiertos.gob.pe, sistemas de consulta y mapas interactivos. Esos enlaces se registraron, pero no se descargaron como parte de esta carga porque no son archivos finitos directos desde el catalogo. Si se requiere una extraccion de esos portales, debe tratarse como una tarea separada por sistema, API o interfaz.

## Herramienta de descarga

El script usado para bajar y reintentar archivos esta en:

```text
herramientas/descargar_catalogo_inei_2026.mjs
```

Permite reusar la descarga con listas de URLs distintas mediante variables de entorno:

```powershell
$env:INEI_DOWNLOAD_INPUT='ruta\\a\\urls.txt'
$env:INEI_DOWNLOAD_MANIFEST='salida.jsonl'
$env:INEI_DOWNLOAD_SUMMARY='resumen.json'
$env:INEI_DOWNLOAD_CONCURRENCY='6'
node herramientas\\descargar_catalogo_inei_2026.mjs
```

## Uso recomendado

Para analisis de datos, comenzar por `descargas/datos/CSV` si se busca carga rapida, o por `SPSS`/`STATA` si importan etiquetas y metadatos estadisticos. Para interpretar variables, cuestionarios y alcance, revisar primero `DocumentosZIP`, `FICHATECNICA` y `DOCUMENTOSMETODOLOGICOS`.

No asumir que dos encuestas con nombres parecidos tienen el mismo diseno muestral, periodo o cobertura. Validar cada estudio con su ficha tecnica y documentos metodologicos antes de combinar bases.
