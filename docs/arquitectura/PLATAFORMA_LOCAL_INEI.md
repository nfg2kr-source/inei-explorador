# Plataforma local INEI

Fecha: 2026-05-11

## Objetivo

Construir una plataforma local completa para explorar los datos INEI ya descargados, preparada para migrar a nube cuando exista financiamiento.

## Capas

```text
apps/web
  Next.js + React + TypeScript
  UI publica e interactiva

apps/api
  FastAPI + Python
  Manifiestos, busqueda, previews y descargas locales

data/geo
  GeoJSON ADM1 Peru

inei_catalogo_base_datos_2026
  Datos originales y manifiestos
```

## Funcionalidades implementadas

- Resumen general de cobertura.
- Graficos de aptitud territorial, formatos y categorias.
- Mapa interactivo con limites ADM1 de Peru.
- Busqueda y filtros de estudios.
- Detalle de estudio con modulos, campos territoriales y archivos asociados.
- Lista filtrable de archivos descargados.
- Previsualizacion local de archivos cuando el formato lo permite.
- Descarga local de archivos desde la API.
- Lista de faltantes confirmados.
- API docs automaticas con OpenAPI.
- Dockerfiles y Compose para migracion.

## Principio tecnico

La app no carga los 17.07 GB en el navegador. El frontend consume API y la API lee manifiestos o archivos bajo demanda. Para produccion, la siguiente etapa es convertir datasets priorizados a Parquet/DuckDB y publicar indicadores curados.

## Ruta de evolucion

1. Validar experiencia local.
2. Crear primeros indicadores curados.
3. Agregar endpoints de indicadores.
4. Pasar mapas de GeoJSON a PMTiles.
5. Contenerizar despliegue.
6. Separar storage grande en snapshot externo o bucket.
