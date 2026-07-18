export interface BackendErrorResponse {
  statusCode?: number;
  details?: string[];
  fields?: Record<string, string[]>;
}

/** Flattens the API's `{ details, fields }` envelope into a flat list of messages. */
export function formatErrors(data: BackendErrorResponse): string[] {
  const messages: string[] = [...(data.details ?? [])];
  for (const [field, fieldMessages] of Object.entries(data.fields ?? {})) {
    for (const message of fieldMessages) {
      messages.push(`${field}: ${message}`);
    }
  }
  return messages;
}
