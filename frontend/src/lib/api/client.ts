export type AuthContext = "individual" | "organisation";

export interface ApiResponse<T> {
  data: T;
  error?: string;
  status: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail?: unknown;
  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const TOKEN_KEYS: Record<AuthContext, string> = {
  individual: "glide_access_token_individual",
  organisation: "glide_access_token_organisation",
};

function browserStorages(): Storage[] {
  const storages: Storage[] = [];
  try {
    storages.push(window.localStorage);
  } catch {
    /* unavailable */
  }
  try {
    storages.push(window.sessionStorage);
  } catch {
    /* unavailable */
  }
  return storages;
}

export function getPersistentValue(key: string): string | null {
  for (const storage of browserStorages()) {
    try {
      const value = storage.getItem(key);
      if (value !== null) return value;
    } catch {
      // Try the next browser storage if this context blocks the first one.
    }
  }
  return null;
}

export function setPersistentValue(key: string, value: string): void {
  let stored = false;
  for (const storage of browserStorages()) {
    try {
      storage.setItem(key, value);
      stored = true;
    } catch {
      // Continue to the fallback storage.
    }
  }
  if (!stored) throw new Error("Browser storage is unavailable for the GLIDE session.");
}

export function removePersistentValue(key: string): void {
  for (const storage of browserStorages()) {
    try {
      storage.removeItem(key);
    } catch {
      /* best-effort cleanup */
    }
  }
}

export function getAccessToken(context: AuthContext): string | null {
  return getPersistentValue(TOKEN_KEYS[context]);
}
export function setAccessToken(context: AuthContext, token: string): void {
  setPersistentValue(TOKEN_KEYS[context], token);
}
export function clearAccessToken(context: AuthContext): void {
  removePersistentValue(TOKEN_KEYS[context]);
}

/** Fired when an authenticated request is rejected, so the app can return to sign-in. */
export const SESSION_EXPIRED_EVENT = "glide:session-expired";
const REQUEST_TIMEOUT_MS = 30_000;
// Resume upload and analysis run the NLP pipeline and can legitimately take longer.
const LONG_REQUEST_TIMEOUT_MS = 120_000;

function inferAuthContext(endpoint: string): AuthContext {
  return endpoint.includes("/organisation/") ? "organisation" : "individual";
}

function errorMessage(detail: unknown, status: number): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail
      .map((item) =>
        typeof item === "object" && item && "msg" in item
          ? String(item.msg).replace(/^Value error, /, "")
          : String(item),
      )
      .join(", ");
  if (detail && typeof detail === "object" && "message" in detail) return String(detail.message);
  return `Request failed with status ${status}`;
}

async function request<T>(
  method: string,
  endpoint: string,
  body?: unknown,
  options: { authContext?: AuthContext; signal?: AbortSignal; responseType?: "auto" | "blob" } = {},
): Promise<ApiResponse<T>> {
  const authContext = options.authContext || inferAuthContext(endpoint);
  const headers = new Headers({ Accept: "application/json" });
  const token = getAccessToken(authContext);
  const hadToken = Boolean(token);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }
  const timeout = AbortSignal.timeout(
    endpoint.includes("/intelligence/resume/") ? LONG_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS,
  );
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  let response: Response;
  let data: any;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { method, headers, body: payload, signal });
    const contentType = response.headers.get("content-type") || "";
    data =
      response.status === 204
        ? undefined
        : contentType.includes("application/json")
          ? await response.json()
          : options.responseType === "blob"
            ? await response.blob()
            : await response.text();
  } catch (error) {
    if (timeout.aborted) throw new ApiError("The GLIDE API took too long to respond. Please try again.", 0);
    throw new ApiError(
      `Unable to reach the GLIDE API: ${error instanceof Error ? error.message : "network error"}`,
      0,
    );
  }
  if (!response.ok) {
    if (response.status === 401) {
      clearAccessToken(authContext);
      if (hadToken && !endpoint.includes("/auth/"))
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: authContext }));
    }
    const detail = data && typeof data === "object" && "detail" in data ? data.detail : data;
    const isAuthEndpoint = endpoint.includes("/auth/");
    const message =
      response.status === 401 && !isAuthEndpoint
        ? hadToken
          ? `GLIDE ${authContext} session expired. Please sign in again.`
          : `GLIDE ${authContext} authentication is required. Please sign in.`
        : errorMessage(detail, response.status);
    throw new ApiError(message, response.status, data);
  }
  return { data: data as T, status: response.status };
}

export const apiClient = {
  get: <T>(endpoint: string, options?: { authContext?: AuthContext; signal?: AbortSignal }) =>
    request<T>("GET", endpoint, undefined, options),
  post: <T>(
    endpoint: string,
    body?: unknown,
    options?: { authContext?: AuthContext; signal?: AbortSignal },
  ) => request<T>("POST", endpoint, body, options),
  /** POST that returns a generated file instead of JSON. */
  postForFile: (endpoint: string, body: unknown, options?: { authContext?: AuthContext }) =>
    request<Blob>("POST", endpoint, body, { ...options, responseType: "blob" }),
  put: <T>(endpoint: string, body?: unknown, options?: { authContext?: AuthContext; signal?: AbortSignal }) =>
    request<T>("PUT", endpoint, body, options),
  patch: <T>(
    endpoint: string,
    body?: unknown,
    options?: { authContext?: AuthContext; signal?: AbortSignal },
  ) => request<T>("PATCH", endpoint, body, options),
  delete: <T>(endpoint: string, options?: { authContext?: AuthContext; signal?: AbortSignal }) =>
    request<T>("DELETE", endpoint, undefined, options),
};

export { API_BASE_URL };
