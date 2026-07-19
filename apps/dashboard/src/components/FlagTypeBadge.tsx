import type { FlagRule } from '@repo/shared';

type FlagType = FlagRule['type'];

const BADGE_STYLES: Record<FlagType, string> = {
  boolean: 'bg-badge-boolean',
  percentage: 'bg-badge-percentage',
  group: 'bg-badge-group',
};

const BADGE_LABELS: Record<FlagType, string> = {
  boolean: 'Boolean',
  percentage: 'Percentage',
  group: 'Group',
};

export function FlagTypeBadge({ type }: { type: FlagType }) {
  return (
    <span
      className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-bold text-badge-ink ${BADGE_STYLES[type]}`}
    >
      {BADGE_LABELS[type]}
    </span>
  );
}
