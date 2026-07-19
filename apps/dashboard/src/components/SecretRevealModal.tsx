import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

interface SecretRevealModalProps {
  title: string;
  secretKey: string;
  onClose: () => void;
}

export function SecretRevealModal({
  title,
  secretKey,
  onClose,
}: SecretRevealModalProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard.writeText(secretKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal onClose={onClose} width={420}>
      <h2 className="mb-4 font-sans text-xl font-bold">{title}</h2>
      <div className="mb-3.5 rounded-md border border-warning-border bg-warning-bg p-2.5 text-xs leading-relaxed text-warning">
        This key is shown only once. Copy and store it somewhere safe now.
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 rounded-md border border-input-border bg-input p-2.5 font-mono text-sm break-all">
          {secretKey}
        </div>
        <Button
          variant="secondary"
          onClick={copy}
          className="whitespace-nowrap"
        >
          {copied ? 'Copied ✓' : 'Copy'}
        </Button>
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={onClose}>Finish</Button>
      </div>
    </Modal>
  );
}
