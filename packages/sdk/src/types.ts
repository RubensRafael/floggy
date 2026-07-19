import type { FlagRule } from '@repo/shared';

export interface SdkConfig {
  serverUrl: string;
  secretKey: string;
  applicationId: string;
  refreshIntervalMs?: number;
}

export type GroupMatch = { group: string } | { anyOf: string[] } | { allOf: string[] };

export type { FlagRule };
