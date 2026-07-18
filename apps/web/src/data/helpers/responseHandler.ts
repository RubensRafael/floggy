import { getCookie, deleteCookie } from "../services/cookies.api";
import { type BackendErrorResponse, formatErrors } from "./errorFormatter";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export type ApiResponse<T> =
  | { data: T; errors: null; status: number }
  | { data: null; errors: string[]; status: number };

export async function responseHandler<T>(
  path: string,
  options?: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
  },
): Promise<ApiResponse<T>> {
  try {
    const token = await getCookie("auth_token");
    const { body, headers: customHeaders, method = "GET" } = options ?? {};

    const headers: Record<string, string> = { ...customHeaders };
    if (body && method !== "GET") {
      headers["Content-Type"] = "application/json";
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({}))) as BackendErrorResponse;

      if (response.status === 401) {
        await deleteCookie("auth_token");
      }

      const formatted = formatErrors(errorData);
      return {
        data: null,
        errors:
          formatted.length > 0
            ? formatted
            : [`Error ${response.status}: ${response.statusText}`],
        status: response.status,
      };
    }

    const contentType = response.headers.get("content-type");
    const data =
      response.status === 204 || !contentType?.includes("application/json")
        ? (null as T)
        : ((await response.json()) as T);

    return { data, errors: null, status: response.status };
  } catch (error) {
    console.error("Error connecting to API", error);
    return { data: null, errors: ["Connection error"], status: 0 };
  }
}
