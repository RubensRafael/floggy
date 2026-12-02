import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { FlagRule } from '@repo/shared';
import { createApplication } from '../data/services/applications.api';
import { listFlags, setFlag } from '../data/services/flags.api';
import { useQuery } from '../hooks/use-query';
import { useMutation } from '../hooks/use-mutation';
import { Button } from '../components/Button';
import { Toggle } from '../components/Toggle';
import { FlagTypeBadge } from '../components/FlagTypeBadge';
import { EmptyState } from '../components/EmptyState';
import { FlagFormModal } from '../components/FlagFormModal';
import { SecretRevealModal } from '../components/SecretRevealModal';

function valueSummary(rule: FlagRule): string {
  if (rule.type === 'boolean') return rule.value ? 'On' : 'Off';
  if (rule.type === 'percentage') return `${rule.value}%`;
  const groups = rule.value as string[];
  return `${groups.length} group${groups.length === 1 ? '' : 's'}`;
}

type FlagModalState =
  { mode: 'create' } | { mode: 'edit'; name: string; rule: FlagRule };

export function ApplicationDetailPage() {
  const { applicationId = '' } = useParams();
  const navigate = useNavigate();
  const [flagModal, setFlagModal] = useState<FlagModalState | null>(null);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  const { data, isLoading, refetch, setData } = useQuery(async () => {
    const res = await listFlags(applicationId);
    if (res.status === 401) {
      navigate('/login');
      return {};
    }
    return res.data ?? {};
  }, [applicationId]);

  const flags = Object.entries(data ?? {});

  const rotateSecret = useMutation(async () => {
    const res = await createApplication(applicationId);
    if (res.data) setNewSecret(res.data.secretKey);
  });

  const toggleFlag = async (flagName: string, rule: FlagRule) => {
    const updated: FlagRule = { ...rule, enabled: !rule.enabled };
    setData((current) => ({ ...(current ?? {}), [flagName]: updated }));
    await setFlag({ applicationId, flagName, rule: updated });
  };

  return (
    <div>
      <Link
        to="/"
        className="mb-1.5 inline-block text-sm text-ink-muted hover:text-ink"
      >
        Applications / {applicationId}
      </Link>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-sans text-2xl font-bold sm:text-3xl">
          {applicationId}
        </h1>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            onClick={() => void rotateSecret.mutate()}
            disabled={rotateSecret.isLoading}
          >
            Rotate secret
          </Button>
          <Button onClick={() => setFlagModal({ mode: 'create' })}>
            + New Flag
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : flags.length === 0 ? (
        <EmptyState
          title="This application doesn't have any flags yet"
          description="Create a flag to control features of your app in real time."
          actionLabel="+ New Flag"
          onAction={() => setFlagModal({ mode: 'create' })}
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {flags.map(([flagName, rule]) => (
            <div
              key={flagName}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-md border border-card-border bg-card p-4 sm:grid-cols-[1fr_110px_160px_60px_40px]"
            >
              <div className="text-sm font-semibold">{flagName}</div>
              <FlagTypeBadge type={rule.type} />
              <div className="hidden text-sm text-ink-muted sm:block">
                {valueSummary(rule)}
                {!rule.enabled && (
                  <span className="ml-1.5 text-xs font-semibold">
                    · Disabled
                  </span>
                )}
              </div>
              <Toggle
                checked={rule.enabled}
                onClick={() => void toggleFlag(flagName, rule)}
                ariaLabel={`Toggle ${flagName}`}
              />
              <button
                type="button"
                onClick={() =>
                  setFlagModal({ mode: 'edit', name: flagName, rule })
                }
                className="cursor-pointer justify-self-end border-none bg-transparent text-base text-ink-muted"
                aria-label={`Edit ${flagName}`}
              >
                ✎
              </button>
            </div>
          ))}
        </div>
      )}

      {flagModal && (
        <FlagFormModal
          applicationId={applicationId}
          mode={flagModal.mode}
          initialName={flagModal.mode === 'edit' ? flagModal.name : undefined}
          initialRule={flagModal.mode === 'edit' ? flagModal.rule : undefined}
          onClose={() => setFlagModal(null)}
          onSaved={() => void refetch()}
        />
      )}

      {newSecret && (
        <SecretRevealModal
          title="Secret rotated"
          secretKey={newSecret}
          onClose={() => setNewSecret(null)}
        />
      )}
    </div>
  );
}
