import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../data/services/auth.api';
import { useMutation } from '../hooks/use-mutation';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { FrogMascot } from '../components/FrogMascot';

export function LoginPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const submit = useMutation(async () => {
    setError(false);
    const res = await login(password);
    if (res.errors) {
      setError(true);
      return;
    }
    navigate('/');
  });

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="flex w-full max-w-[400px] flex-col items-center gap-1.5 rounded-lg border border-card-border bg-card p-10">
        <FrogMascot expression="neutral" size={64} className="mb-2" />
        <h1 className="font-sans text-2xl font-bold">Floggy</h1>
        <p className="mb-4 text-center text-sm text-ink-muted">
          Enter the master password to access the dashboard
        </p>
        <form
          className="w-full"
          onSubmit={(event) => {
            event.preventDefault();
            void submit.mutate();
          }}
        >
          <Input
            type="password"
            placeholder="Master password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoFocus
          />
          {error && (
            <p className="mt-1 text-left text-xs text-danger">
              Invalid password
            </p>
          )}
          <Button
            type="submit"
            disabled={submit.isLoading}
            className="mt-4 w-full"
          >
            {submit.isLoading ? '…' : 'Log in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
