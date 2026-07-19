import type { ReactNode } from 'react';

interface ModalProps {
  onClose: () => void;
  width?: number;
  children: ReactNode;
}

export function Modal({ onClose, width = 420, children }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-overlay p-4"
      onClick={onClose}
    >
      <div
        className="w-full rounded-lg border border-card-border bg-card p-7"
        style={{ maxWidth: width }}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
