/**
 * Exhaustiveness guard for `switch`/`if` chains over a union. Reaching this at
 * runtime means a variant was added without handling it — a compile error flags
 * the missing case at the call site.
 */
export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}
