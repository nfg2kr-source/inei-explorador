import csv
import io
import json
import os
import re
import sys
import tempfile
import urllib.parse
import zipfile
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = ROOT / "inei_catalogo_base_datos_2026"
MANIFESTS = DATA_ROOT / "manifiestos"
PYDEPS = ROOT / ".tmp_pydeps"
if PYDEPS.exists():
    sys.path.insert(0, str(PYDEPS))

try:
    import dbfread
except Exception:
    dbfread = None

try:
    import pyreadstat
except Exception:
    pyreadstat = None


GEO_STRONG = [
    "ubigeo",
    "ccdd",
    "ccpp",
    "ccdi",
    "departamento",
    "provincia",
    "distrito",
    "nomdep",
    "nompro",
    "nomdis",
    "nombdep",
    "nombprov",
    "nombdist",
    "coddep",
    "codpro",
    "coddis",
    "cod_dpto",
    "cod_prov",
    "cod_dist",
    "depa",
    "dpto",
]

GEO_MEDIUM = [
    "region",
    "región",
    "dominio",
    "area",
    "área",
    "ambito",
    "ámbito",
    "zona",
    "depart",
    "prov",
    "dist",
]

SAMPLING_ONLY = [
    "conglome",
    "vivienda",
    "hogar",
    "codperso",
    "nro_hogar",
    "factor",
    "fac",
    "peso",
    "estrato",
]


def norm_text(value):
    if value is None:
        return ""
    value = str(value).lower()
    repl = str.maketrans("áéíóúüñ", "aeiouun")
    return value.translate(repl)


def parse_key(url_or_path):
    m = re.search(r"/(\d+)-Modulo(\d+)\.zip$", str(url_or_path), flags=re.I)
    if not m:
        m = re.search(r"\\(\d+)-Modulo(\d+)\.zip$", str(url_or_path), flags=re.I)
    if not m:
        m = re.search(r"^(\d+)-Modulo(\d+)\.zip$", str(url_or_path), flags=re.I)
    if not m:
        return None
    return f"{m.group(1)}-Modulo{m.group(2)}"


def parse_code_module(key):
    m = re.match(r"(\d+)-Modulo(\d+)", key)
    return m.group(1), m.group(2)


def load_page_records():
    records = []
    path = MANIFESTS / "links_extraidos_navegador.jsonl"
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            if line.strip():
                records.append(json.loads(line))
    return records


def build_catalog_index(records):
    by_key = {}
    for rec in records:
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(rec.get("navigate_url") or "").query)
        study = urllib.parse.unquote_plus((q.get("cmbencuesta") or [""])[0])
        year = (q.get("cmbanno") or [""])[0]
        period = (q.get("cmbTrimestre") or q.get("cmbperiodo") or [""])[0]

        module_names = {}
        for link in rec.get("all_links") or []:
            m = re.search(
                r"VerPreguntas\('([^']+)','([^']+)','([^']*)','([^']*)'\)",
                link,
                flags=re.I,
            )
            if m:
                code, module, encoded_study, encoded_module = m.groups()
                key = f"{code}-Modulo{module}"
                module_names[key] = urllib.parse.unquote_plus(encoded_module).replace("<br />", " ").replace("<b>", "").replace("</b>", "")
                if not study:
                    study = urllib.parse.unquote_plus(encoded_study)

        for link in rec.get("file_links") or []:
            key = parse_key(link)
            if not key:
                continue
            current = by_key.setdefault(
                key,
                {
                    "key": key,
                    "study": study,
                    "year": year,
                    "period": period,
                    "module_name": "",
                    "source_pages": set(),
                    "urls": set(),
                },
            )
            current["study"] = current["study"] or study
            current["year"] = current["year"] or year
            current["period"] = current["period"] or period
            current["module_name"] = current["module_name"] or module_names.get(key, "")
            current["source_pages"].add(rec.get("navigate_url") or rec.get("source_url") or "")
            current["urls"].add(link)

    for item in by_key.values():
        item["source_pages"] = sorted(item["source_pages"])
        item["urls"] = sorted(item["urls"])
    return by_key


def build_file_index():
    by_key = defaultdict(dict)
    for folder in ["CSV", "DBF", "SPSS", "STATA"]:
        for file_path in (DATA_ROOT / "descargas" / "datos" / folder).glob("*.zip"):
            key = parse_key(file_path.name)
            if key:
                by_key[key][folder] = str(file_path)
    return by_key


def read_csv_headers_from_zip(zip_path):
    headers = []
    entries = []
    with zipfile.ZipFile(zip_path) as zf:
        for entry in zf.infolist():
            if entry.is_dir() or not entry.filename.lower().endswith(".csv"):
                continue
            entries.append(entry.filename)
            with zf.open(entry) as fh:
                raw = fh.readline(65536)
            text = None
            for encoding in ("utf-8-sig", "latin-1", "cp1252"):
                try:
                    text = raw.decode(encoding)
                    break
                except Exception:
                    pass
            if not text:
                continue
            try:
                delimiter = ","
                if text.count(";") > text.count(","):
                    delimiter = ";"
                elif text.count("\t") > text.count(","):
                    delimiter = "\t"
                row = next(csv.reader([text], delimiter=delimiter))
            except Exception:
                row = re.split(r"[;,|\t]", text.strip())
            headers.extend([col.strip().strip('"') for col in row if col.strip()])
    return headers, entries


def read_dbf_headers_from_zip(zip_path):
    headers = []
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        with zipfile.ZipFile(zip_path) as zf:
            for entry in zf.infolist():
                if entry.is_dir() or not entry.filename.lower().endswith(".dbf"):
                    continue
                entries.append(entry.filename)
                out = tmp_path / Path(entry.filename).name
                out.write_bytes(zf.read(entry))
                if dbfread:
                    table = dbfread.DBF(str(out), load=False, ignore_missing_memofile=True, char_decode_errors="ignore")
                    headers.extend(table.field_names)
                else:
                    headers.extend(parse_dbf_header(out))
    return headers, entries


def parse_dbf_header(path):
    data = Path(path).read_bytes()
    if len(data) < 32:
        return []
    header_len = int.from_bytes(data[8:10], "little")
    names = []
    pos = 32
    while pos + 32 <= min(header_len, len(data)):
        if data[pos] == 0x0D:
            break
        raw = data[pos : pos + 11].split(b"\x00", 1)[0]
        try:
            names.append(raw.decode("ascii", errors="ignore").strip())
        except Exception:
            pass
        pos += 32
    return names


def read_stat_headers_from_zip(zip_path, ext):
    if not pyreadstat:
        return [], [], {}
    headers = []
    labels = {}
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        with zipfile.ZipFile(zip_path) as zf:
            for entry in zf.infolist():
                if entry.is_dir() or not entry.filename.lower().endswith(ext):
                    continue
                entries.append(entry.filename)
                out = tmp_path / Path(entry.filename).name
                with zf.open(entry) as src, out.open("wb") as dst:
                    while True:
                        chunk = src.read(1024 * 1024)
                        if not chunk:
                            break
                        dst.write(chunk)
                try:
                    if ext == ".sav":
                        _, meta = pyreadstat.read_sav(str(out), metadataonly=True)
                    else:
                        _, meta = pyreadstat.read_dta(str(out), metadataonly=True)
                    headers.extend(meta.column_names or [])
                    labels.update(meta.column_names_to_labels or {})
                except Exception:
                    pass
    return headers, entries, labels


def dedupe_keep_order(values):
    seen = set()
    out = []
    for value in values:
        if value and value not in seen:
            seen.add(value)
            out.append(value)
    return out


def classify_geo(headers, labels=None):
    labels = labels or {}
    fields = dedupe_keep_order(headers)
    haystack = []
    for field in fields:
        label = labels.get(field, "")
        haystack.append((field, norm_text(field), norm_text(label)))

    strong_hits = []
    medium_hits = []
    sampling_hits = []
    for raw, name, label in haystack:
        combined = f"{name} {label}"
        if any(token in combined for token in GEO_STRONG):
            strong_hits.append(raw)
        elif any(token in combined for token in GEO_MEDIUM):
            medium_hits.append(raw)
        elif any(token in combined for token in SAMPLING_ONLY):
            sampling_hits.append(raw)

    strong_hits = dedupe_keep_order(strong_hits)
    medium_hits = dedupe_keep_order(medium_hits)
    sampling_hits = dedupe_keep_order(sampling_hits)

    if strong_hits:
        classification = "mapa_bueno"
        reason = "Tiene campos geograficos directos como departamento/provincia/distrito/ubigeo o codigos equivalentes."
    elif medium_hits:
        classification = "mapa_limitado"
        reason = "Tiene campos territoriales amplios o de area, pero no se detecto ubicacion administrativa fina."
    elif sampling_hits:
        classification = "no_mapa_directo"
        reason = "Solo se detectaron identificadores de encuesta/muestra o pesos, no ubicacion territorial util para mapa publico."
    else:
        classification = "no_mapa_directo"
        reason = "No se detectaron campos geograficos en cabeceras/metadatos inspeccionados."

    return classification, reason, strong_hits, medium_hits, sampling_hits


def inspect_module(files):
    headers = []
    labels = {}
    entries = []
    inspected_formats = []
    errors = []

    # Prefer open tabular headers. If no evidence appears, inspect stat metadata.
    for fmt in ["CSV", "DBF"]:
        if fmt not in files:
            continue
        try:
            if fmt == "CSV":
                h, e = read_csv_headers_from_zip(files[fmt])
            else:
                h, e = read_dbf_headers_from_zip(files[fmt])
            headers.extend(h)
            entries.extend([f"{fmt}:{x}" for x in e])
            inspected_formats.append(fmt)
        except Exception as exc:
            errors.append(f"{fmt}: {exc}")

    current_class, *_ = classify_geo(headers, labels)
    if current_class != "mapa_bueno":
        for fmt, ext in [("STATA", ".dta"), ("SPSS", ".sav")]:
            if fmt not in files:
                continue
            try:
                h, e, l = read_stat_headers_from_zip(files[fmt], ext)
                headers.extend(h)
                labels.update(l)
                entries.extend([f"{fmt}:{x}" for x in e])
                inspected_formats.append(fmt)
            except Exception as exc:
                errors.append(f"{fmt}: {exc}")
            current_class, *_ = classify_geo(headers, labels)
            if current_class == "mapa_bueno":
                break

    classification, reason, strong, medium, sampling = classify_geo(headers, labels)
    return {
        "inspected_formats": dedupe_keep_order(inspected_formats),
        "entries": dedupe_keep_order(entries)[:20],
        "field_count": len(dedupe_keep_order(headers)),
        "geo_strong_fields": strong[:30],
        "geo_medium_fields": medium[:30],
        "sampling_fields": sampling[:20],
        "classification": classification,
        "reason": reason,
        "errors": errors,
    }


def aggregate_by_study(rows):
    grouped = defaultdict(list)
    for row in rows:
        grouped[row["study"] or "(sin nombre)"].append(row)

    study_rows = []
    for study, items in grouped.items():
        counts = defaultdict(int)
        years = set()
        formats = set()
        strong = set()
        medium = set()
        for item in items:
            counts[item["classification"]] += 1
            if item.get("year"):
                years.add(str(item["year"]))
            for fmt in item.get("formats", []):
                formats.add(fmt)
            strong.update(item.get("geo_strong_fields", []))
            medium.update(item.get("geo_medium_fields", []))
        total = len(items)
        if counts["mapa_bueno"] > 0:
            overall = "mapa_bueno"
        elif counts["mapa_limitado"] > 0:
            overall = "mapa_limitado"
        else:
            overall = "no_mapa_directo"
        study_rows.append(
            {
                "study": study,
                "years": sorted(years),
                "module_count": total,
                "formats": sorted(formats),
                "overall_map_fit": overall,
                "mapa_bueno_modules": counts["mapa_bueno"],
                "mapa_limitado_modules": counts["mapa_limitado"],
                "no_mapa_directo_modules": counts["no_mapa_directo"],
                "evidence_strong_fields": sorted(strong)[:25],
                "evidence_medium_fields": sorted(medium)[:25],
            }
        )
    return sorted(study_rows, key=lambda x: (x["overall_map_fit"], x["study"]))


def main():
    records = load_page_records()
    catalog = build_catalog_index(records)
    file_index = build_file_index()
    keys = sorted(set(catalog) | set(file_index))

    rows = []
    for idx, key in enumerate(keys, start=1):
        info = catalog.get(key, {"key": key, "study": "", "year": "", "period": "", "module_name": ""})
        files = file_index.get(key, {})
        inspected = inspect_module(files)
        code, module = parse_code_module(key)
        rows.append(
            {
                "key": key,
                "code": code,
                "module": module,
                "study": info.get("study", ""),
                "year": info.get("year", ""),
                "period": info.get("period", ""),
                "module_name": info.get("module_name", ""),
                "formats": sorted(files.keys()),
                **inspected,
            }
        )
        if idx % 50 == 0:
            print(f"scanned {idx}/{len(keys)}", file=sys.stderr)

    studies = aggregate_by_study(rows)

    out_modules = MANIFESTS / "analisis_geografico_modulos.json"
    out_studies = MANIFESTS / "analisis_geografico_estudios.json"
    out_summary = MANIFESTS / "analisis_geografico_resumen.json"
    out_csv = MANIFESTS / "analisis_geografico_estudios.csv"

    out_modules.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    out_studies.write_text(json.dumps(studies, ensure_ascii=False, indent=2), encoding="utf-8")
    with out_csv.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=[
                "study",
                "years",
                "module_count",
                "formats",
                "overall_map_fit",
                "mapa_bueno_modules",
                "mapa_limitado_modules",
                "no_mapa_directo_modules",
                "evidence_strong_fields",
                "evidence_medium_fields",
            ],
        )
        writer.writeheader()
        for row in studies:
            writer.writerow(
                {
                    **row,
                    "years": "; ".join(row["years"]),
                    "formats": "; ".join(row["formats"]),
                    "evidence_strong_fields": "; ".join(row["evidence_strong_fields"]),
                    "evidence_medium_fields": "; ".join(row["evidence_medium_fields"]),
                }
            )

    summary = {
        "modules": len(rows),
        "studies": len(studies),
        "modules_by_classification": dict(sorted(defaultdict(int, {k: sum(1 for r in rows if r["classification"] == k) for k in ["mapa_bueno", "mapa_limitado", "no_mapa_directo"]}).items())),
        "studies_by_classification": dict(sorted(defaultdict(int, {k: sum(1 for r in studies if r["overall_map_fit"] == k) for k in ["mapa_bueno", "mapa_limitado", "no_mapa_directo"]}).items())),
        "outputs": {
            "modules": str(out_modules),
            "studies": str(out_studies),
            "studies_csv": str(out_csv),
        },
    }
    out_summary.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
