export function flagsRedisKey(applicationId: string): string {
  return `${applicationId}:flags`;
}
