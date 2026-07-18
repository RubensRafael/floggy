export interface SdkConfig {
  serverUrl: string;
  secretKey: string;
  applicationId: string;
  refreshIntervalMs?: number;
}

export interface FlagRule {
  type: 'boolean' | 'percentage';
  value: boolean | number;
  enabled: boolean;
}
