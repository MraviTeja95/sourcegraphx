import type {
  DependenciesResponse,
  ImpactResponse,
  Project,
  ProjectDetail,
  SearchResult,
} from "@/types/api";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(status === 404 ? "Project not found" : "The API request failed");
    this.name = "ApiRequestError";
    this.status = status;
  }
}

const ATTEMPTS = 3;
const TIMEOUT_MS = 32_000;
const RETRY_DELAYS_MS = [1_500, 3_000];

async function request<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${API_URL}${path}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) {
        throw new ApiRequestError(response.status);
      }
      return await response.json() as T;
    } catch (error) {
      // Render's free service can take a minute to wake up. Only retry
      // transient failures: timeouts, network errors, proxy responses and 5xx.
      const retryable = !(error instanceof ApiRequestError) ||
        error.status === 408 || error.status >= 500;
      if (!retryable || attempt === ATTEMPTS - 1) throw error;
    } finally {
      clearTimeout(timeout);
    }

    await new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
  }
  throw new Error("The graph service is unavailable");
}

export function getProjects() {
  return request<Project[]>("/api/projects");
}

export function getProject(id: string) {
  return request<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`);
}

export function getDependencies(id: string) {
  return request<DependenciesResponse>(`/api/projects/${encodeURIComponent(id)}/dependencies`);
}

export function getImpact(id: string) {
  return request<ImpactResponse>(`/api/projects/${encodeURIComponent(id)}/impact`);
}

export function search(query: string) {
  return request<SearchResult[]>(`/api/search?q=${encodeURIComponent(query)}`);
}