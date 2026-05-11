export type Fit = "mapa_bueno" | "mapa_limitado" | "no_mapa_directo" | string;

export type Study = {
  study: string;
  slug: string;
  years: string[];
  years_text: string;
  module_count: number;
  formats: string[];
  formats_text: string;
  overall_map_fit: Fit;
  mapa_bueno_modules: number;
  mapa_limitado_modules: number;
  no_mapa_directo_modules: number;
  evidence_strong_fields: string[];
  evidence_medium_fields: string[];
};

export type Module = {
  key: string;
  code: string;
  module: string;
  study: string;
  study_slug: string;
  year: string;
  module_name: string;
  formats: string[];
  entries: string[];
  field_count: number;
  geo_strong_fields: string[];
  geo_medium_fields: string[];
  sampling_fields: string[];
  classification: Fit;
  reason: string;
  downloads?: DownloadFile[];
};

export type DownloadFile = {
  id: string;
  url: string;
  group: string;
  category: string;
  outputPath: string;
  relativePath: string;
  status: string;
  filename: string;
  exists: boolean;
  size_mb: number;
  module_key?: string;
};

export type Summary = {
  coverage: {
    downloaded_files?: number;
    total_unique_file_urls_detected?: number;
    gb_downloaded?: number;
    unavailable_404?: number;
    interactive_or_external_links_not_finite_downloads?: number;
  };
  geo_summary: {
    modules?: number;
    studies?: number;
    modules_by_classification?: Record<string, number>;
    studies_by_classification?: Record<string, number>;
  };
  counts: {
    studies: number;
    modules: number;
    download_targets: number;
    local_files: number;
    failures: number;
  };
  map_fit: Record<string, number>;
  formats: Record<string, number>;
  years: Record<string, number>;
  category_series: Array<{ name: string; files: number; gb: number }>;
  top_studies: Array<{ study: string; slug: string; module_count: number; fit: Fit }>;
  top_geo_fields: Array<{ field: string; count: number }>;
};

export type Insights = {
  cards: Array<{ title: string; value: string; detail: string }>;
  questions: string[];
};

export type StudiesResponse = { items: Study[]; total: number };
export type ModulesResponse = { items: Module[]; total: number };
export type StudyDetail = { study: Study; modules: Module[] };
export type DownloadPage = { items: DownloadFile[]; total: number; page: number; page_size: number };
export type FailureList = { items: Array<{ url: string; error: string }>; total: number };
export type Preview = {
  filename: string;
  size_mb: number;
  kind: string;
  entries?: string[];
  selected_entry?: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
  notice?: string;
};
