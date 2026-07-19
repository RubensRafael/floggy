import { useState } from 'react';
import type { FlagRule } from '@repo/shared';
import { setFlag } from '../data/services/flags.api';
import { useMutation } from '../hooks/use-mutation';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import { Toggle } from './Toggle';

type FlagType = FlagRule['type'];

interface FlagFormModalProps {
  applicationId: string;
  mode: 'create' | 'edit';
  initialName?: string;
  initialRule?: FlagRule;
  onClose: () => void;
  onSaved: () => void;
}

const TABS: { type: FlagType; label: string }[] = [
  { type: 'boolean', label: 'Boolean' },
  { type: 'percentage', label: 'Percentage' },
  { type: 'group', label: 'Group' },
];

export function FlagFormModal({
  applicationId,
  mode,
  initialName = '',
  initialRule,
  onClose,
  onSaved,
}: FlagFormModalProps) {
  const [name, setName] = useState(initialName);
  const [type, setType] = useState<FlagType>(initialRule?.type ?? 'boolean');
  const [boolValue, setBoolValue] = useState(
    initialRule?.type === 'boolean' ? Boolean(initialRule.value) : true,
  );
  const [percentage, setPercentage] = useState(
    initialRule?.type === 'percentage' ? Number(initialRule.value) : 50,
  );
  const [groups, setGroups] = useState<string[]>(
    initialRule?.type === 'group' ? (initialRule.value as string[]) : [],
  );
  const [groupInput, setGroupInput] = useState('');
  const [enabled, setEnabled] = useState(initialRule?.enabled ?? true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addGroup = () => {
    const value = groupInput.trim();
    if (!value) return;
    setGroups((current) => [...current, value]);
    setGroupInput('');
  };

  const removeGroup = (index: number) => {
    setGroups((current) => current.filter((_, i) => i !== index));
  };

  const submit = useMutation(async () => {
    const flagName = name.trim();
    if (!flagName) return;

    const rule: FlagRule =
      type === 'boolean'
        ? { type: 'boolean', value: boolValue, enabled }
        : type === 'percentage'
          ? { type: 'percentage', value: percentage, enabled }
          : { type: 'group', value: groups, enabled };

    setError(null);
    const res = await setFlag({ applicationId, flagName, rule });
    if (res.errors) {
      setError(res.errors[0] ?? 'Something went wrong');
      return;
    }
    onSaved();
    onClose();
  });

  return (
    <Modal onClose={onClose} width={440}>
      <h2 className="mb-4 font-sans text-xl font-bold">
        {mode === 'create' ? 'New Flag' : 'Edit Flag'}
      </h2>

      <label className="mb-1.5 block text-xs font-semibold">Flag name</label>
      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={mode === 'edit'}
        placeholder="e.g. new-checkout"
        className={mode === 'edit' ? 'opacity-50' : ''}
        autoFocus={mode === 'create'}
      />

      <label className="mt-4 mb-1.5 block text-xs font-semibold">Type</label>
      <div className="flex gap-1.5 rounded-md border border-input-border bg-input p-1">
        {TABS.map((tab) => (
          <button
            key={tab.type}
            type="button"
            onClick={() => setType(tab.type)}
            className={`flex-1 cursor-pointer rounded-md border-none py-2 font-sans text-xs font-bold ${
              type === tab.type
                ? 'bg-primary text-primary-ink'
                : 'bg-transparent text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {type === 'boolean' && (
          <div className="flex items-center justify-between rounded-md border border-input-border bg-input px-4 py-3.5">
            <span className="text-sm font-semibold">
              {boolValue ? 'On' : 'Off'}
            </span>
            <Toggle
              checked={boolValue}
              onClick={() => setBoolValue((v) => !v)}
              size="lg"
              ariaLabel="Toggle value"
            />
          </div>
        )}

        {type === 'percentage' && (
          <>
            <HelpToggle
              open={helpOpen}
              onToggle={() => setHelpOpen((v) => !v)}
            />
            {helpOpen && (
              <p className="mb-3 rounded-md border border-input-border bg-input p-2.5 text-xs leading-relaxed text-ink-muted">
                Percentage of unique users who get access to this feature — e.g.
                "half of users will see a new sidebar". The percentage is
                calculated from the unique identifier you pass to the SDK. More
                details in the{' '}
                <a href="/docs" target="_blank" className="text-primary">
                  documentation
                </a>
                .
              </p>
            )}
            <div className="flex items-center gap-3.5">
              <input
                type="range"
                min={0}
                max={100}
                value={percentage}
                onChange={(event) => setPercentage(Number(event.target.value))}
                className="flex-1 accent-primary"
              />
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={percentage}
                  onChange={(event) => {
                    let v = Number(event.target.value);
                    if (Number.isNaN(v)) v = 0;
                    v = Math.max(0, Math.min(100, v));
                    setPercentage(v);
                  }}
                  className="w-14 rounded-md border border-input-border bg-input px-2 py-2 text-center text-sm text-ink outline-none"
                />
                <span className="text-sm text-ink-muted">%</span>
              </div>
            </div>
          </>
        )}

        {type === 'group' && (
          <>
            <HelpToggle
              open={helpOpen}
              onToggle={() => setHelpOpen((v) => !v)}
            />
            {helpOpen && (
              <p className="mb-3 rounded-md border border-input-border bg-input p-2.5 text-xs leading-relaxed text-ink-muted">
                This flag defines a list of allowed groups. In your code, you
                tell the SDK which group (or groups) the current user belongs
                to, and the feature is enabled only if there's a match with the
                groups selected here. More details in the{' '}
                <a href="/docs" target="_blank" className="text-primary">
                  documentation
                </a>
                .
              </p>
            )}
            <div className="flex gap-2">
              <Input
                value={groupInput}
                onChange={(event) => setGroupInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addGroup();
                  }
                }}
                placeholder="group name"
              />
              <button
                type="button"
                onClick={addGroup}
                className="cursor-pointer rounded-md border-none bg-primary px-4 py-2.5 font-sans text-xs font-bold whitespace-nowrap text-primary-ink"
              >
                Add
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {groups.map((group, index) => (
                <div
                  key={`${group}-${index}`}
                  className="flex items-center gap-1.5 rounded-full border border-input-border bg-input px-2.5 py-1.5 text-xs"
                >
                  <span>{group}</span>
                  <button
                    type="button"
                    onClick={() => removeGroup(index)}
                    className="cursor-pointer border-none bg-transparent p-0 text-ink-muted"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="my-5 h-px bg-card-border" />
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Enabled</span>
        <Toggle
          checked={enabled}
          onClick={() => setEnabled((v) => !v)}
          ariaLabel="Toggle enabled"
        />
      </div>

      {error && <p className="mt-3 text-xs text-danger">{error}</p>}

      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => void submit.mutate()}
          disabled={submit.isLoading}
        >
          Save
        </Button>
      </div>
    </Modal>
  );
}

function HelpToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="mb-2.5 flex items-center gap-1.5">
      <span className="text-xs text-ink-muted">How it works</span>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-input-border bg-transparent text-[10px] text-ink-muted"
      >
        ?
      </button>
    </div>
  );
}
