import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';

const tabs = [
  { to: '/admin/mensageria', label: 'Templates', end: true },
  { to: '/admin/mensageria/historico', label: 'Histórico', end: false },
];

export function MessagingTabs() {
  return (
    <div className="flex gap-2 border-b border-border">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'px-4 py-2 text-sm -mb-px border-b-2 transition-colors',
              isActive
                ? 'border-primary text-foreground font-medium'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
}
