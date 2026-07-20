export interface SdkConfig {
  serverUrl: string;
  secretKey: string;
  applicationId: string;
  refreshIntervalMs?: number;
}

export type GroupMatch = { group: string } | { anyOf: string[] } | { allOf: string[] };

export interface FlagRule {
  type: 'boolean' | 'percentage' | 'group';
  value: boolean | number | string[];
  enabled: boolean;
}
