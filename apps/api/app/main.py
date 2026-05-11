from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import re
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

try:
    from dbfread import DBF
except Exception:  # pragma: no cover
    DBF = None

try:
    import pyreadstat
except Exception:  # pragma: no cover
    pyreadstat = None


REPO_ROOT = Path(__file__).resolve().parents[3]
DATA_ROOT = Path(os.environ.get("INEI_DATA_ROOT", REPO_ROOT / "inei_catalogo_base_datos_2026"))
MANIFESTS = DATA_ROOT / "manifiestos"
GEOJSON_ADM1 = REPO_ROOT / "data" / "geo" / "peru_adm1_geoboundaries_simplified.geojson"


def read_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8-sig") as fh:
        return json.load(fh)


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    if not path.exists():
        return rows
    with path.open("r", encoding="utf-8-sig") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return rows


def clean_text(value: Any) -> Any:
    if not isinstance(value, str):
        return value
    return value.replace("ï¿½", "-").replace("\ufffd", "-").strip()


def clean_record(record: dict[str, Any]) -> dict[str, Any]:
    cleaned: dict[str, Any] = {}
    for key, value in record.items():
        if isinstance(value, str):
            cleaned[key] = clean_text(value)
        elif isinstance(value, list):
            cleaned[key] = [clean_text(item) for item in value]
        else:
            cleaned[key] = value
    return cleaned


def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", clean_text(text)).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", normalized).strip("-").lower()
    return slug or "item"


def file_id_for(value: str) -> str:
    return hashlib.sha1(value.encode("utf-8", errors="ignore")).hexdigest()[:16]


def module_key_from_text(text: str) -> str | None:
    match = re.search(r"(\d+-Modulo\d+)", text, flags=re.IGNORECASE)
    if not match:
        return None
    return match.group(1)


def safe_rel(path: Path) -> str:
    try:
        return str(path.relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


class IneiStore:
    def __init__(self) -> None:
        self.coverage = read_json(MANIFESTS / "verificacion_cobertura_total.json", {})
        self.geo_summary = read_json(MANIFESTS / "analisis_geografico_resumen.json", {})
        self.failures = read_json(MANIFESTS / "fallidos_confirmados_404.json", [])
        self.studies = [self.prepare_study(row) for row in read_json(MANIFESTS / "analisis_geografico_estudios.json", [])]
        self.modules = [self.prepare_module(row) for row in read_json(MANIFESTS / "analisis_geografico_modulos.json", [])]
        self.downloads = self.prepare_downloads()
        self.downloads_by_id = {row["id"]: row for row in self.downloads}
        self.modules_by_study = self.group_modules()
        self.downloads_by_module = self.group_downloads_by_module()

    def prepare_study(self, row: dict[str, Any]) -> dict[str, Any]:
        item = clean_record(row)
        item["slug"] = slugify(item.get("study", ""))
        item["years_text"] = ", ".join(item.get("years") or []) or "Sin anio"
        item["formats_text"] = ", ".join(item.get("formats") or []) or "Sin formato"
        return item

    def prepare_module(self, row: dict[str, Any]) -> dict[str, Any]:
        item = clean_record(row)
        item["study_slug"] = slugify(item.get("study", ""))
        item["slug"] = slugify(f"{item.get('key', '')}-{item.get('module_name', '')}")
        return item

    def prepare_downloads(self) -> list[dict[str, Any]]:
        rows = read_jsonl(MANIFESTS / "descargas_archivos.jsonl") + read_jsonl(
            MANIFESTS / "descargas_directas_catalogo.jsonl"
        )
        unique: dict[str, dict[str, Any]] = {}
        for row in rows:
            output = row.get("outputPath") or row.get("output_path") or row.get("url", "")
            if not output:
                continue
            path = Path(output)
            item = clean_record(row)
            item["id"] = file_id_for(str(output))
            item["filename"] = path.name
            item["exists"] = path.exists()
            item["size_mb"] = round((path.stat().st_size if path.exists() else item.get("bytes", 0)) / 1024 / 1024, 3)
            item["relativePath"] = safe_rel(path)
            item["module_key"] = module_key_from_text(str(item.get("url", ""))) or module_key_from_text(path.name)
            unique[item["id"]] = item
        return sorted(unique.values(), key=lambda row: (row.get("category", ""), row.get("filename", "")))

    def group_modules(self) -> dict[str, list[dict[str, Any]]]:
        grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for module in self.modules:
            grouped[module["study_slug"]].append(module)
        return grouped

    def group_downloads_by_module(self) -> dict[str, list[dict[str, Any]]]:
        grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for download in self.downloads:
            key = download.get("module_key")
            if key:
                grouped[key].append(download)
        return grouped

    def summary(self) -> dict[str, Any]:
        formats = Counter()
        fit = Counter()
        years = Counter()
        fields = Counter()
        for study in self.studies:
            fit[study.get("overall_map_fit", "sin_clasificar")] += 1
            for fmt in study.get("formats") or []:
                formats[fmt] += 1
            for year in study.get("years") or []:
                years[year] += 1
            for field in (study.get("evidence_strong_fields") or []) + (study.get("evidence_medium_fields") or []):
                fields[field] += 1

        category_series = []
        for row in self.coverage.get("by_category", []):
            category_series.append(
                {
                    "name": row.get("Category", "sin categoria"),
                    "files": row.get("Count", 0),
                    "gb": row.get("GB", 0),
                }
            )

        return {
            "coverage": self.coverage,
            "geo_summary": self.geo_summary,
            "counts": {
                "studies": len(self.studies),
                "modules": len(self.modules),
                "download_targets": len(self.downloads),
                "local_files": sum(1 for row in self.downloads if row.get("exists")),
                "failures": len(self.failures),
            },
            "map_fit": dict(fit),
            "formats": dict(formats),
            "years": dict(years),
            "category_series": category_series,
            "top_studies": sorted(
                [
                    {
                        "study": row.get("study"),
                        "slug": row.get("slug"),
                        "module_count": row.get("module_count", 0),
                        "fit": row.get("overall_map_fit"),
                    }
                    for row in self.studies
                ],
                key=lambda row: row["module_count"],
                reverse=True,
            )[:12],
            "top_geo_fields": [{"field": key, "count": value} for key, value in fields.most_common(14)],
        }


store = IneiStore()
app = FastAPI(
    title="Explorador INEI API",
    version="0.1.0",
    description="API local para explorar manifiestos y datos publicos INEI descargados.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "data_root": str(DATA_ROOT),
        "manifest_root": str(MANIFESTS),
        "geojson": GEOJSON_ADM1.exists(),
    }


@app.get("/api/summary")
def summary() -> dict[str, Any]:
    return store.summary()


@app.get("/api/insights")
def insights() -> dict[str, Any]:
    summary_data = store.summary()
    coverage = summary_data["coverage"]
    return {
        "cards": [
            {
                "title": "Archivo publico reunido",
                "value": f"{coverage.get('downloaded_files', len(store.downloads)):,}",
                "detail": f"{coverage.get('gb_downloaded', 0)} GB verificados en disco",
            },
            {
                "title": "Mapa posible",
                "value": str(summary_data["map_fit"].get("mapa_bueno", 0)),
                "detail": "estudios con campos territoriales directos",
            },
            {
                "title": "Faltantes confirmados",
                "value": str(len(store.failures)),
                "detail": "enlaces publicos que respondieron HTTP 404",
            },
            {
                "title": "Formatos estadisticos",
                "value": str(len(summary_data["formats"])),
                "detail": ", ".join(sorted(summary_data["formats"].keys())),
            },
        ],
        "questions": [
            "Que estudios se pueden llevar a un mapa sin forzar la informacion?",
            "Que formatos pesan mas y cuales conviene convertir primero?",
            "Que bases tienen mas modulos y por tanto mas potencial de historias?",
            "Que datos quedaron publicados pero no disponibles por error 404?",
        ],
    }


@app.get("/api/studies")
def studies(
    q: str = "",
    fit: str = "",
    fmt: str = "",
    year: str = "",
    sort: str = "modules_desc",
) -> dict[str, Any]:
    items = store.studies
    if q:
        q_norm = q.lower()
        items = [row for row in items if q_norm in row.get("study", "").lower()]
    if fit:
        items = [row for row in items if row.get("overall_map_fit") == fit]
    if fmt:
        items = [row for row in items if fmt.upper() in (row.get("formats") or [])]
    if year:
        items = [row for row in items if year in (row.get("years") or [])]

    if sort == "name":
        items = sorted(items, key=lambda row: row.get("study", ""))
    elif sort == "map":
        order = {"mapa_bueno": 0, "mapa_limitado": 1, "no_mapa_directo": 2}
        items = sorted(items, key=lambda row: (order.get(row.get("overall_map_fit"), 9), row.get("study", "")))
    else:
        items = sorted(items, key=lambda row: row.get("module_count", 0), reverse=True)

    return {"items": items, "total": len(items)}


@app.get("/api/studies/{slug}")
def study_detail(slug: str) -> dict[str, Any]:
    study = next((row for row in store.studies if row["slug"] == slug), None)
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    modules = store.modules_by_study.get(slug, [])
    enriched_modules = []
    for module in modules:
        key = module.get("key")
        downloads = store.downloads_by_module.get(key, [])
        enriched_modules.append({**module, "downloads": downloads})
    return {"study": study, "modules": enriched_modules}


@app.get("/api/modules")
def modules(
    q: str = "",
    study_slug: str = "",
    fit: str = "",
    fmt: str = "",
    limit: int = Query(200, ge=1, le=1000),
) -> dict[str, Any]:
    items = store.modules
    if q:
        q_norm = q.lower()
        items = [
            row
            for row in items
            if q_norm in row.get("study", "").lower()
            or q_norm in row.get("module_name", "").lower()
            or q_norm in row.get("key", "").lower()
        ]
    if study_slug:
        items = [row for row in items if row.get("study_slug") == study_slug]
    if fit:
        items = [row for row in items if row.get("classification") == fit]
    if fmt:
        items = [row for row in items if fmt.upper() in (row.get("formats") or [])]

    return {"items": items[:limit], "total": len(items)}


@app.get("/api/downloads")
def downloads(
    q: str = "",
    category: str = "",
    status: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
) -> dict[str, Any]:
    items = store.downloads
    if q:
        q_norm = q.lower()
        items = [
            row
            for row in items
            if q_norm in row.get("filename", "").lower()
            or q_norm in row.get("url", "").lower()
            or q_norm in row.get("relativePath", "").lower()
        ]
    if category:
        items = [row for row in items if row.get("category") == category]
    if status:
        items = [row for row in items if row.get("status") == status]
    total = len(items)
    start = (page - 1) * page_size
    return {"items": items[start : start + page_size], "total": total, "page": page, "page_size": page_size}


@app.get("/api/failures")
def failures() -> dict[str, Any]:
    return {"items": store.failures, "total": len(store.failures)}


@app.get("/api/geography/departments")
def departments_geojson() -> FileResponse:
    if not GEOJSON_ADM1.exists():
        raise HTTPException(status_code=404, detail="GeoJSON not found")
    return FileResponse(GEOJSON_ADM1, media_type="application/geo+json")


@app.get("/api/files/{file_id}/download")
def file_download(file_id: str) -> FileResponse:
    item = store.downloads_by_id.get(file_id)
    if not item:
        raise HTTPException(status_code=404, detail="File not found")
    path = Path(item.get("outputPath", ""))
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    return FileResponse(path, filename=path.name)


@app.get("/api/files/{file_id}/preview")
def file_preview(file_id: str, rows: int = Query(12, ge=1, le=50)) -> dict[str, Any]:
    item = store.downloads_by_id.get(file_id)
    if not item:
        raise HTTPException(status_code=404, detail="File not found")
    path = Path(item.get("outputPath", ""))
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    return preview_path(path, rows)


def preview_path(path: Path, rows: int) -> dict[str, Any]:
    suffix = path.suffix.lower()
    base = {"filename": path.name, "size_mb": round(path.stat().st_size / 1024 / 1024, 3)}
    if suffix == ".zip":
        with zipfile.ZipFile(path) as zf:
            entries = [info.filename for info in zf.infolist() if not info.is_dir()]
            selected = select_preview_entry(entries)
            if not selected:
                return {**base, "kind": "zip", "entries": entries[:80], "columns": [], "rows": []}
            with zf.open(selected) as fh:
                nested = preview_stream(selected, fh.read(min(zf.getinfo(selected).file_size, 5_000_000)), rows)
            return {**base, "kind": "zip", "entries": entries[:80], "selected_entry": selected, **nested}
    return {**base, **preview_regular_file(path, rows)}


def select_preview_entry(entries: list[str]) -> str | None:
    preferred = [".csv", ".dbf", ".dta", ".sav", ".txt"]
    for ext in preferred:
        for entry in entries:
            if entry.lower().endswith(ext):
                return entry
    return entries[0] if entries else None


def preview_stream(name: str, content: bytes, rows: int) -> dict[str, Any]:
    lower = name.lower()
    if lower.endswith((".csv", ".txt")):
        return preview_csv_bytes(content, rows)
    return {"kind": "binary", "columns": [], "rows": [], "notice": f"Vista tabular no disponible para {name} dentro del ZIP."}


def preview_regular_file(path: Path, rows: int) -> dict[str, Any]:
    lower = path.name.lower()
    if lower.endswith((".csv", ".txt")):
        return preview_csv_bytes(path.read_bytes()[:5_000_000], rows)
    if lower.endswith(".dbf") and DBF:
        table = DBF(str(path), load=False, char_decode_errors="ignore")
        columns = [field.name for field in table.fields]
        sample = []
        for index, record in enumerate(table):
            if index >= rows:
                break
            sample.append({key: clean_text(value) for key, value in dict(record).items()})
        return {"kind": "dbf", "columns": columns, "rows": sample}
    if lower.endswith((".sav", ".dta")) and pyreadstat:
        reader = pyreadstat.read_sav if lower.endswith(".sav") else pyreadstat.read_dta
        df, meta = reader(str(path), row_limit=rows)
        return {"kind": lower.rsplit(".", 1)[-1], "columns": list(meta.column_names), "rows": df.fillna("").to_dict("records")}
    return {"kind": "binary", "columns": [], "rows": [], "notice": "Formato no previsualizable desde la API local."}


def preview_csv_bytes(content: bytes, rows: int) -> dict[str, Any]:
    text = decode_bytes(content)
    sample = text.splitlines()[: rows + 1]
    if not sample:
        return {"kind": "csv", "columns": [], "rows": []}
    dialect = csv.Sniffer().sniff("\n".join(sample[:5])) if len(sample) > 1 else csv.excel
    reader = csv.DictReader(io.StringIO("\n".join(sample)), dialect=dialect)
    return {
        "kind": "csv",
        "columns": reader.fieldnames or [],
        "rows": [dict(row) for _, row in zip(range(rows), reader)],
    }


def decode_bytes(content: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-8", "latin-1", "cp1252"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("latin-1", errors="ignore")
