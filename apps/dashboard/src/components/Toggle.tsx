interface ToggleProps {
  checked: boolean;
  onClick: () => void;
  size?: 'sm' | 'lg';
  ariaLabel?: string;
}

export function Toggle({
  checked,
  onClick,
  size = 'sm',
  ariaLabel,
}: ToggleProps) {
  const track = size === 'sm' ? 'w-[44px] h-[24px]' : 'w-[52px] h-[28px]';
  const knob = size === 'sm' ? 'w-[20px] h-[20px]' : 'w-[24px] h-[24px]';
  const onLeft = size === 'sm' ? 'left-[22px]' : 'left-[26px]';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={checked}
      onClick={onClick}
      className={`relative shrink-0 cursor-pointer rounded-full border-none p-0 transition-colors ${track} ${
        checked ? 'bg-primary' : 'bg-input-border'
      }`}
    >
      <span
        className={`absolute top-0.5 rounded-full bg-white transition-[left] ${knob} ${
          checked ? onLeft : 'left-0.5'
        }`}
      />
    </button>
  );
}
