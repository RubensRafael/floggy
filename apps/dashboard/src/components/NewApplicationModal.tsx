import { useState } from 'react';
import { createApplication } from '../data/services/applications.api';
import { useMutation } from '../hooks/use-mutation';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import { SecretRevealModal } from './SecretRevealModal';

interface NewApplicationModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function NewApplicationModal({
  onClose,
  onCreated,
}: NewApplicationModalProps) {
  const [applicationId, setApplicationId] = useState('');
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation(async () => {
    const id = applicationId.trim();
    if (!id) return;
    setError(null);
    const res = await createApplication(id);
    if (res.errors) {
      setError(res.errors[0] ?? 'Something went wrong');
      return;
    }
    setSecretKey(res.data.secretKey);
  });

  if (secretKey) {
    return (
      <SecretRevealModal
        title="Secret generated"
        secretKey={secretKey}
        onClose={() => {
          onCreated();
          onClose();
        }}
      />
    );
  }

  return (
    <Modal onClose={onClose} width={420}>
      <h2 className="mb-4 font-sans text-xl font-bold">New Application</h2>
      <label className="mb-1.5 block text-xs font-semibold">
        Application ID
      </label>
      <Input
        value={applicationId}
        onChange={(event) => setApplicationId(event.target.value)}
        placeholder="e.g. my-web-app"
        autoFocus
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => void submit.mutate()}
          disabled={submit.isLoading}
        >
          Create
        </Button>
      </div>
    </Modal>
  );
}
