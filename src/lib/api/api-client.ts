import "server-only";

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly retryAfter: string | null = null,
    public readonly detail: string | null = null) {
    super("No se pudo completar la solicitud al backend.");
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const configuredUrl = process.env.BACKEND_API_URL?.trim();
  if (!configuredUrl) throw new Error("Falta configurar BACKEND_API_URL.");
  const base = new URL(configuredUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    throw new Error("BACKEND_API_URL debe ser una URL HTTP(S) sin credenciales, query ni fragmento.");
  }
  const timeout = Number(process.env.BACKEND_API_TIMEOUT_MS ?? "10000");
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("BACKEND_API_TIMEOUT_MS debe ser un entero positivo.");
  const url = new URL(path, `${base.href.replace(/\/$/, "")}/`);
  if (url.origin !== base.origin || !url.pathname.startsWith(`${base.pathname.replace(/\/$/, "")}/`)) {
    throw new Error("Ruta de API inválida.");
  }
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    let detail: string | null = null;
    if (response.status >= 400 && response.status < 500) {
      try {
        const problem: unknown = await response.json();
        if (problem && typeof problem === "object" && "detail" in problem
          && typeof problem.detail === "string" && problem.detail.trim()) {
          detail = problem.detail.trim();
        }
      } catch { /* Preserve the HTTP error when its body is empty or is not JSON. */ }
    }
    throw new ApiError(response.status, response.headers.get("Retry-After"), detail);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
