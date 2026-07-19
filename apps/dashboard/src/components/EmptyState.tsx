import { FrogMascot } from './FrogMascot';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 py-20 text-center">
      <FrogMascot expression="happy" size={130} />
      <div className="mt-2 font-sans text-xl font-bold">{title}</div>
      <div className="mb-3.5 text-sm text-ink-muted">{description}</div>
      <Button onClick={onAction}>{actionLabel}</Button>
    </div>
  );
}
