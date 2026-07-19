import { type BackendErrorResponse, formatErrors } from './errorFormatter';

const API_BASE_URL = '/api/v1';

export type ApiResponse<T> =
  | { data: T; errors: null; status: number }
  | { data: null; errors: string[]; status: number };

export async function responseHandler<T>(
  path: string,
  options?: {
    method?: string;
    body?: unknown;
  },
): Promise<ApiResponse<T>> {
  try {
    const { body, method = 'GET' } = options ?? {};

    const headers: Record<string, string> = {};
    if (body && method !== 'GET') {
      headers['Content-Type'] = 'application/json';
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

    const contentType = response.headers.get('content-type');
    const data =
      response.status === 204 || !contentType?.includes('application/json')
        ? (null as T)
        : ((await response.json()) as T);

    return { data, errors: null, status: response.status };
  } catch (error) {
    console.error('Error connecting to API', error);
    return { data: null, errors: ['Connection error'], status: 0 };
  }
}
