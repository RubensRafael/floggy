import type { InputHTMLAttributes } from 'react';

export function Input({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-md border border-input-border bg-input px-3.5 py-3 font-sans text-sm text-ink outline-none disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
