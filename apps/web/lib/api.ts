import type {
  DownloadPage,
  FailureList,
  Insights,
  ModulesResponse,
  Preview,
  StudiesResponse,
  StudyDetail,
  Summary,
} from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => getJson<{ ok: boolean; data_root: string; manifest_root: string; geojson: boolean }>("/health"),
  summary: () => getJson<Summary>("/api/summary"),
  insights: () => getJson<Insights>("/api/insights"),
  studies: (params = "") => getJson<StudiesResponse>(`/api/studies${params}`),
  study: (slug: string) => getJson<StudyDetail>(`/api/studies/${slug}`),
  modules: (params = "") => getJson<ModulesResponse>(`/api/modules${params}`),
  downloads: (params = "") => getJson<DownloadPage>(`/api/downloads${params}`),
  failures: () => getJson<FailureList>("/api/failures"),
  preview: (id: string) => getJson<Preview>(`/api/files/${id}/preview`),
  downloadUrl: (id: string) => `${API_URL}/api/files/${id}/download`,
  departmentsUrl: () => `${API_URL}/api/geography/departments`,
};

