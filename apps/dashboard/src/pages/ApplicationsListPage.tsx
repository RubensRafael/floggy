import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listApplications } from '../data/services/applications.api';
import { useQuery } from '../hooks/use-query';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { NewApplicationModal } from '../components/NewApplicationModal';

export function ApplicationsListPage() {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading, refetch } = useQuery(async () => {
    const res = await listApplications();
    if (res.status === 401) {
      navigate('/login');
      return [];
    }
    return res.data ?? [];
  });

  const apps = data ?? [];

  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-3">
        <h1 className="font-sans text-2xl font-bold sm:text-3xl">
          Applications
        </h1>
        <Button onClick={() => setModalOpen(true)}>+ New Application</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Create your first application to start managing feature flags."
          actionLabel="+ New Application"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
          {apps.map((app) => (
            <button
              type="button"
              key={app.applicationId}
              onClick={() =>
                navigate(
                  `/applications/${encodeURIComponent(app.applicationId)}`,
                )
              }
              className="flex cursor-pointer flex-col gap-1.5 rounded-lg border border-card-border bg-card p-5 text-left font-sans hover:border-primary/60"
            >
              <div className="text-base font-bold">{app.applicationId}</div>
              <div className="text-sm text-ink-muted">
                {app.flagCount === 0
                  ? 'no flags yet'
                  : `${app.flagCount} flag${app.flagCount === 1 ? '' : 's'}`}
              </div>
            </button>
          ))}
        </div>
      )}

      {modalOpen && (
        <NewApplicationModal
          onClose={() => setModalOpen(false)}
          onCreated={() => void refetch()}
        />
      )}
    </div>
  );
}
