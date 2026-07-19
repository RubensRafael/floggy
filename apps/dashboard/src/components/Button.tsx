import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'rounded-md px-5 py-3 text-sm font-bold font-sans cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60';
  const styles =
    variant === 'primary'
      ? 'border-none bg-primary text-primary-ink hover:brightness-110'
      : 'border border-input-border bg-transparent text-ink hover:bg-white/5';

  return (
    <button
      type={type}
      className={`${base} ${styles} ${className}`}
      {...props}
    />
  );
}
