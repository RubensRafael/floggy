import { SdkConfig, FlagRule } from './types';

export class FlagClient {
  private config: SdkConfig;
  private flagsStore: Map<string, FlagRule> = new Map();
  private intervalId: NodeJS.Timeout | null = null;

  constructor(config: SdkConfig) {
    this.config = { refreshIntervalMs: 15000, ...config };
  }

  async init(): Promise<void> {
    await this.fetchFlags();

    this.intervalId = setInterval(() => {
      this.fetchFlags().catch((err) =>
        console.error('[SDK-Flags] Sync failed:', err),
      );
    }, this.config.refreshIntervalMs);
  }

  private async fetchFlags(): Promise<void> {
    try {
      const response = await fetch(`${this.config.serverUrl}/api/v1/flags/sync`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.secretKey}`,
          'X-Application-Id': this.config.applicationId,
        },
      });

      if (!response.ok) throw new Error(`Status: ${response.status}`);

      const flags: Record<string, FlagRule> = await response.json();

      this.flagsStore.clear();

      for (const [key, rule] of Object.entries(flags)) {
        this.flagsStore.set(key, rule);
      }
    } catch (error) {
      console.warn('[SDK-Flags] Refresh failed, keeping previous cache.', error);
    }
  }

  isEnabled(flagName: string, subjectId?: string): boolean {
    const rule = this.flagsStore.get(flagName);

    if (!rule || !rule.enabled) return false;

    if (rule.type === 'boolean') return !!rule.value;

    if (rule.type === 'percentage' && subjectId) {
      const percentageLimit = rule.value as number;
      const subjectHash = this.calculateHash(`${subjectId}:${flagName}`);

      return subjectHash < percentageLimit;
    }

    return false;
  }

  // Deterministic bucket 0-99 per (subjectId, flagName). A good hash spreads
  // inputs evenly, so "bucket < value" approximates a "value%" rollout.
  private calculateHash(str: string): number {
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return Math.abs(hash) % 100;
  }

  destroy(): void {
    if (this.intervalId) clearInterval(this.intervalId);
  }
}

export type { SdkConfig, FlagRule };
