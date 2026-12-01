import { LogOut } from 'lucide-react';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { MenuItem, Popover } from './Popover';

export function UserMenu({ dark = false }: { dark?: boolean }) {
  const user = useSession((s) => s.user);
  if (!user) return null;
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Popover
      align="end"
      className="menu"
      trigger={({ toggle, ref }) => (
        <button ref={ref} className={`avatar${dark ? ' avatar--on-dark' : ''}`} onClick={toggle} aria-label="Account">
          {initials}
        </button>
      )}
    >
      <div className="menu-user">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
      </div>
      <hr />
      <MenuItem
        icon={<LogOut size={16} />}
        onClick={async () => {
          await api.logout();
          location.href = '/';
        }}
      >
        Sign out
      </MenuItem>
    </Popover>
  );
}
