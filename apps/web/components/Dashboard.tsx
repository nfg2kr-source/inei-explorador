"use client";

import {
  AlertTriangle,
  BarChart3,
  Database,
  Download,
  FileSearch,
  Filter,
  Globe2,
  Layers,
  Map,
  Search,
  Server,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api, API_URL } from "../lib/api";
import type { DownloadFile, FailureList, Insights, Preview, StudiesResponse, Study, StudyDetail, Summary } from "../lib/types";
import { ChartPanel } from "./ChartPanel";
import { MapPanel } from "./MapPanel";

const fitLabels: Record<string, string> = {
  mapa_bueno: "Buen mapa",
  mapa_limitado: "Mapa limitado",
  no_mapa_directo: "No directo",
};

const fitDescription: Record<string, string> = {
  mapa_bueno: "Tiene campos territoriales claros.",
  mapa_limitado: "Tiene ubicacion amplia o parcial.",
  no_mapa_directo: "No muestra ubicacion usable en cabeceras.",
};

export function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [studies, setStudies] = useState<Study[]>([]);
  const [downloads, setDownloads] = useState<DownloadFile[]>([]);
  const [downloadTotal, setDownloadTotal] = useState(0);
  const [failures, setFailures] = useState<FailureList | null>(null);
  const [selectedStudy, setSelectedStudy] = useState<StudyDetail | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [query, setQuery] = useState("");
  const [fit, setFit] = useState("");
  const [format, setFormat] = useState("");
  const [sort, setSort] = useState("modules_desc");
  const [fileQuery, setFileQuery] = useState("");
  const [fileCategory, setFileCategory] = useState("");
  const [apiStatus, setApiStatus] = useState("verificando");

  useEffect(() => {
    async function boot() {
      try {
        await api.health();
        setApiStatus("activo");
        const [summaryData, insightData, studiesData, downloadsData, failureData] = await Promise.all([
          api.summary(),
          api.insights(),
          api.studies(),
          api.downloads("?page_size=40"),
          api.failures(),
        ]);
        setSummary(summaryData);
        setInsights(insightData);
        setStudies(studiesData.items);
        setDownloads(downloadsData.items);
        setDownloadTotal(downloadsData.total);
        setFailures(failureData);
      } catch (error) {
        setApiStatus("sin conexion");
        console.error(error);
      }
    }
    boot();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (fit) params.set("fit", fit);
    if (format) params.set("fmt", format);
    if (sort) params.set("sort", sort);
    api
      .studies(`?${params.toString()}`)
      .then((data: StudiesResponse) => setStudies(data.items))
      .catch(console.error);
  }, [query, fit, format, sort]);

  useEffect(() => {
    const params = new URLSearchParams({ page_size: "40" });
    if (fileQuery) params.set("q", fileQuery);
    if (fileCategory) params.set("category", fileCategory);
    api
      .downloads(`?${params.toString()}`)
      .then((data) => {
        setDownloads(data.items);
        setDownloadTotal(data.total);
      })
      .catch(console.error);
  }, [fileQuery, fileCategory]);

  const formatOptions = useMemo(() => Object.keys(summary?.formats || {}).sort(), [summary]);
  const categoryOptions = useMemo(() => summary?.category_series.map((item) => item.name.split("/").at(-1) || item.name) || [], [summary]);
  const categoryRawOptions = useMemo(() => summary?.category_series.map((item) => item.name) || [], [summary]);

  async function openStudy(study: Study) {
    setSelectedStudy(await api.study(study.slug));
  }

  async function openPreview(file: DownloadFile) {
    setLoadingPreview(true);
    try {
      setPreview(await api.preview(file.id));
    } finally {
      setLoadingPreview(false);
    }
  }

  const mapFitChart = Object.entries(summary?.map_fit || {}).map(([name, value]) => ({ name: fitLabels[name] || name, value }));
  const formatChart = Object.entries(summary?.formats || {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const categoryChart = (summary?.category_series || [])
    .map((item) => ({ name: item.name.replace("datos/", "").replace("documentos/", ""), value: item.files }))
    .sort((a, b) => a.value - b.value)
    .slice(-10);

  return (
    <main>
      <header className="topbar">
        <div>
          <span className="eyebrow">Explorador educativo local</span>
          <h1>Pais en Datos</h1>
        </div>
        <div className="topbar-actions">
          <span className={`status-pill ${apiStatus === "activo" ? "ok" : ""}`}>
            <Server size={15} /> API {apiStatus}
          </span>
          <a className="icon-button text-button" href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
            API docs
          </a>
        </div>
      </header>

      <section className="intro-band">
        <div>
          <h2>Datos publicos convertidos en una superficie explorable</h2>
          <p>
            Esta version local usa los manifiestos y archivos descargados para navegar estudios, formatos, faltantes,
            previsualizar archivos y preparar mapas reales para indicadores territoriales curados.
          </p>
        </div>
        <div className="question-stack">
          {(insights?.questions || []).map((question) => (
            <span key={question}>{question}</span>
          ))}
        </div>
      </section>

      <section className="metric-grid">
        {(insights?.cards || fallbackCards(summary)).map((card) => (
          <article className="metric-card" key={card.title}>
            <span>{card.title}</span>
            <strong>{card.value}</strong>
            <p>{card.detail}</p>
          </article>
        ))}
      </section>

      <section className="visual-grid">
        <ChartPanel title="Aptitud territorial" subtitle="Estudios agrupados por seguridad para mapa" kind="donut" data={mapFitChart} />
        <ChartPanel title="Formatos disponibles" subtitle="Presencia por estudio" kind="donut" data={formatChart} />
      </section>

      <section className="wide-grid">
        <ChartPanel title="Categorias descargadas" subtitle="Archivos por grupo de descarga" kind="bar" data={categoryChart} />
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Campos territoriales frecuentes</h2>
              <p>Senales para unir data con mapas sin inventar ubicaciones.</p>
            </div>
            <Layers size={20} />
          </div>
          <div className="field-cloud">
            {(summary?.top_geo_fields || []).map((field) => (
              <span key={field.field}>
                {field.field} <b>{field.count}</b>
              </span>
            ))}
          </div>
        </section>
      </section>

      <MapPanel />

      <section className="panel explorer">
        <div className="section-heading">
          <div>
            <h2>Explorar estudios</h2>
            <p>{studies.length} estudios visibles. Filtra por nombre, formato o aptitud territorial.</p>
          </div>
          <Filter size={20} />
        </div>
        <div className="toolbar">
          <label className="search-box">
            <Search size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar estudio, encuesta o tema" />
          </label>
          <select value={fit} onChange={(event) => setFit(event.target.value)} aria-label="Aptitud para mapa">
            <option value="">Toda aptitud</option>
            <option value="mapa_bueno">Buen mapa</option>
            <option value="mapa_limitado">Mapa limitado</option>
            <option value="no_mapa_directo">No directo</option>
          </select>
          <select value={format} onChange={(event) => setFormat(event.target.value)} aria-label="Formato">
            <option value="">Todo formato</option>
            {formatOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Orden">
            <option value="modules_desc">Mas modulos</option>
            <option value="map">Mejor mapa</option>
            <option value="name">Nombre</option>
          </select>
        </div>
        <div className="study-grid">
          {studies.map((study) => (
            <button className="study-card" key={study.slug} onClick={() => openStudy(study)}>
              <span className={`fit-badge ${study.overall_map_fit}`}>{fitLabels[study.overall_map_fit] || study.overall_map_fit}</span>
              <h3>{study.study}</h3>
              <p>{fitDescription[study.overall_map_fit] || "Clasificacion pendiente."}</p>
              <div className="study-meta">
                <span>{study.module_count} modulos</span>
                <span>{study.formats_text}</span>
                <span>{study.years_text}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedStudy ? (
        <section className="panel detail-panel">
          <div className="section-heading">
            <div>
              <span className={`fit-badge ${selectedStudy.study.overall_map_fit}`}>
                {fitLabels[selectedStudy.study.overall_map_fit] || selectedStudy.study.overall_map_fit}
              </span>
              <h2>{selectedStudy.study.study}</h2>
              <p>{selectedStudy.modules.length} modulos relacionados con archivos descargados cuando el catalogo lo permite.</p>
            </div>
            <button className="icon-button" onClick={() => setSelectedStudy(null)} aria-label="Cerrar detalle">
              Cerrar
            </button>
          </div>
          <div className="detail-grid">
            <InfoBlock title="Campos fuertes" items={selectedStudy.study.evidence_strong_fields} />
            <InfoBlock title="Campos medios" items={selectedStudy.study.evidence_medium_fields} />
            <InfoBlock title="Formatos" items={selectedStudy.study.formats} />
          </div>
          <div className="module-list">
            {selectedStudy.modules.slice(0, 80).map((module) => (
              <article className="module-row" key={module.key}>
                <div>
                  <strong>{module.module_name || module.key}</strong>
                  <p>{module.reason}</p>
                  <span>{module.field_count} campos | {module.formats.join(", ")}</span>
                </div>
                <div className="module-actions">
                  {(module.downloads || []).slice(0, 4).map((file) => (
                    <button className="icon-button" key={file.id} onClick={() => openPreview(file)}>
                      <FileSearch size={16} /> {file.category}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="panel file-panel">
        <div className="section-heading">
          <div>
            <h2>Archivos descargados</h2>
            <p>{downloadTotal.toLocaleString("es-PE")} objetivos indexados; los faltantes quedan marcados y no se ocultan.</p>
          </div>
          <Database size={20} />
        </div>
        <div className="toolbar">
          <label className="search-box">
            <Search size={18} />
            <input value={fileQuery} onChange={(event) => setFileQuery(event.target.value)} placeholder="Buscar archivo, modulo o URL" />
          </label>
          <select value={fileCategory} onChange={(event) => setFileCategory(event.target.value)} aria-label="Categoria">
            <option value="">Toda categoria</option>
            {categoryRawOptions.map((item, index) => (
              <option key={item} value={item}>
                {categoryOptions[index]}
              </option>
            ))}
          </select>
        </div>
        <div className="file-table">
          {downloads.map((file) => (
            <div className="file-row" key={file.id}>
              <div>
                <strong>{file.filename}</strong>
                <span>{file.category} | {file.size_mb} MB | {file.exists ? "en disco" : "no encontrado"}</span>
              </div>
              <div className="file-actions">
                <button className="icon-button" onClick={() => openPreview(file)}>
                  <FileSearch size={16} /> Vista
                </button>
                <a className="icon-button" href={api.downloadUrl(file.id)}>
                  <Download size={16} /> Descargar
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {preview ? (
        <section className="panel preview-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{preview.kind}</span>
              <h2>{preview.filename}</h2>
              <p>{preview.selected_entry || preview.notice || `${preview.size_mb} MB`}</p>
            </div>
            {loadingPreview ? <span className="status-pill">cargando</span> : null}
          </div>
          {preview.columns.length ? (
            <div className="preview-table-wrap">
              <table>
                <thead>
                  <tr>
                    {preview.columns.slice(0, 18).map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, index) => (
                    <tr key={index}>
                      {preview.columns.slice(0, 18).map((column) => (
                        <td key={column}>{String(row[column] ?? "")}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">{preview.notice || "El archivo no ofrece una vista tabular directa."}</p>
          )}
        </section>
      ) : null}

      <section className="bottom-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Faltantes verificados</h2>
              <p>{failures?.total || 0} enlaces respondieron HTTP 404.</p>
            </div>
            <AlertTriangle size={20} />
          </div>
          <div className="failure-list">
            {(failures?.items || []).slice(0, 16).map((failure) => (
              <span key={failure.url}>{failure.url}</span>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Preparado para nube</h2>
              <p>La separacion actual permite mover web, API y datos curados a servicios distintos.</p>
            </div>
            <Globe2 size={20} />
          </div>
          <div className="deploy-steps">
            <span><Map size={16} /> Mapas: GeoJSON ahora, PMTiles despues</span>
            <span><BarChart3 size={16} /> Graficos: indicadores curados por API</span>
            <span><Database size={16} /> Datos: manifiestos locales hoy, Parquet/DuckDB despues</span>
            <span><Server size={16} /> Backend: FastAPI listo para contenedor</span>
          </div>
        </section>
      </section>
    </main>
  );
}

function InfoBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="info-block">
      <span>{title}</span>
      <div>
        {(items || []).slice(0, 24).map((item) => (
          <b key={item}>{item}</b>
        ))}
        {!items?.length ? <em>Sin campos detectados</em> : null}
      </div>
    </div>
  );
}

function fallbackCards(summary: Summary | null) {
  return [
    {
      title: "Estudios",
      value: String(summary?.counts.studies || "--"),
      detail: "agrupados desde manifiestos geograficos",
    },
    {
      title: "Modulos",
      value: String(summary?.counts.modules || "--"),
      detail: "inspeccionados por cabeceras y metadatos",
    },
    {
      title: "Descargas",
      value: String(summary?.counts.local_files || "--"),
      detail: "archivos disponibles en disco local",
    },
    {
      title: "Faltantes",
      value: String(summary?.counts.failures || "--"),
      detail: "enlaces publicos no disponibles",
    },
  ];
}
