import { useNavigate } from 'react-router-dom';
import { logout } from '../data/services/auth.api';

export function SettingsPage() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div>
      <h1 className="mb-6 font-sans text-2xl font-bold opacity-90">Settings</h1>
      <div className="max-w-[480px] rounded-md border border-card-border bg-card p-6">
        <div className="mb-2 text-sm font-bold">Session</div>
        <p className="mb-4 text-sm leading-relaxed text-ink-muted">
          Access to this dashboard is done through a master password shared
          across the team. There are no individual accounts.
        </p>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="cursor-pointer rounded-md border border-input-border bg-transparent px-4 py-2.5 font-sans text-sm font-semibold"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
