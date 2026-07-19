import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FrogMascot } from './FrogMascot';
import { logout } from '../data/services/auth.api';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2.5 text-sm font-semibold ${
    isActive ? 'bg-white/8 text-ink' : 'text-ink-muted'
  }`;

export function DashboardLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="flex flex-row flex-wrap items-center gap-1 border-b border-card-border bg-sidebar p-4 md:min-h-screen md:flex-col md:items-stretch md:border-r md:border-b-0">
        <div className="flex items-center gap-2.5 px-2 md:pb-6">
          <FrogMascot expression="neutral" size={30} />
          <span className="font-sans text-lg font-bold">Floggy</span>
        </div>
        <NavLink to="/" end className={navItemClass}>
          Applications
        </NavLink>
        <NavLink to="/settings" className={navItemClass}>
          Settings
        </NavLink>
        <div className="hidden flex-1 md:block" />
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="cursor-pointer rounded-md border-none bg-transparent px-3 py-2.5 text-left font-sans text-sm font-semibold text-ink-muted"
        >
          Log out
        </button>
      </aside>
      <main className="px-6 py-8 md:px-12 md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
