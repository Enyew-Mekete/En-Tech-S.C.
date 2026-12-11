export interface ApiResponse<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

/**
 * Performs a same-origin API request and parses JSON safely so non-JSON server/proxy
 * responses produce an explicit server status error instead of a misleading JSON SyntaxError.
 */
export async function apiJsonRequest<T = Record<string, unknown>>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    headers?: Record<string, string>;
  } = {}
): Promise<ApiResponse<T>> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers || {}),
  };

  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
    serializedBody = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }

  const res = await fetch(normalizedPath, {
    method: options.method || "GET",
    credentials: "include",
    headers,
    body: serializedBody,
  });

  const rawText = await res.text();
  let parsed: Record<string, unknown> | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const serverMessage =
      (parsed && typeof parsed.error === "string" && parsed.error) ||
      (parsed && typeof parsed.message === "string" && parsed.message) ||
      (rawText && rawText.trim().startsWith("<")
        ? `API endpoint (${normalizedPath}) returned HTML instead of JSON (HTTP ${res.status}). Check Vercel /api routing.`
        : `Server returned HTTP ${res.status}.`);
    return {
      ok: false,
      status: res.status,
      data: parsed as T | null,
      error: serverMessage,
    };
  }

  if (rawText && parsed === null) {
    return {
      ok: false,
      status: res.status,
      data: null,
      error: rawText.trim().startsWith("<")
        ? `API endpoint (${normalizedPath}) returned HTML instead of JSON. Check Vercel /api routing.`
        : "Received invalid non-JSON response from API server.",
    };
  }

  return {
    ok: true,
    status: res.status,
    data: parsed as T | null,
    error: null,
  };
}
