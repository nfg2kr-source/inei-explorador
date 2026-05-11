# Pais en Datos - Explorador INEI

Herramienta local y cloud-ready para explorar la data publica INEI descargada en este proyecto.

## Que incluye

- API FastAPI sobre manifiestos, estudios, modulos, descargas, faltantes y previsualizacion de archivos.
- Frontend Next.js con dashboard, graficos, mapa, buscadores, detalle de estudios y tabla de archivos.
- Capa GeoJSON ADM1 de Peru desde geoBoundaries para mapas territoriales.
- Scripts de desarrollo local.
- Dockerfiles y `compose.yaml` para despliegue futuro.

## Requisitos locales

- Node.js 24+
- npm
- Python 3.11+

## Instalacion

```powershell
npm install
npm run setup:api
```

## Desarrollo local

```powershell
npm run dev
```

Servicios:

- Web: http://127.0.0.1:3000
- API: http://127.0.0.1:8000
- API docs: http://127.0.0.1:8000/docs

Si ya existe la API levantada y solo quieres reiniciar la web:

```powershell
npm --workspace apps/web run dev
```

## Datos

Por defecto la API lee:

```text
inei_catalogo_base_datos_2026/
```

Puedes cambiarlo con:

```powershell
$env:INEI_DATA_ROOT="F:\ruta\a\inei_catalogo_base_datos_2026"
```

## Despliegue futuro

La arquitectura esta separada para migrar a nube:

- `apps/web`: frontend publico.
- `apps/api`: API.
- `data/geo`: activos geograficos.
- `inei_catalogo_base_datos_2026`: datos descargados, idealmente montados como volumen o publicados como snapshot externo.

Para contenedores:

```powershell
docker compose up --build
```

## Verificacion realizada

- `npm run api:check`
- `npm run web:build`
- `GET http://127.0.0.1:8000/health`
- `GET http://127.0.0.1:8000/api/summary`
- `GET http://127.0.0.1:8000/api/files/{id}/preview`
- carga de `http://127.0.0.1:3000` en navegador integrado

## Riesgo tecnico conocido

`npm audit` reporta dos avisos moderados por `postcss@8.4.31`, dependencia transitiva incluida por `next@16.2.6`. No se aplico `npm audit fix --force` porque propone un cambio mayor inseguro para la arquitectura actual. La mitigacion practica es no procesar CSS no confiable generado por usuarios y actualizar Next cuando exista una version estable que incluya `postcss >= 8.5.10`.

## Fuente geografica

La capa `data/geo/peru_adm1_geoboundaries_simplified.geojson` proviene de geoBoundaries gbOpen para Peru ADM1. La metadata de geoBoundaries reporta fuente Wikimedia Commons y licencia Public Domain para esa capa.
