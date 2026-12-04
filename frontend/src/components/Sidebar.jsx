import { NavLink } from 'react-router-dom';

const links = [
  { to: '/app/dashboard',     label: 'Dashboard',     icon: '📊' },
  { to: '/app/students',      label: 'Students',      icon: '🎓' },
  { to: '/app/payments',      label: 'Payments',      icon: '💰' },
  { to: '/app/users',         label: 'Users',         icon: '👥' },
  { to: '/app/staff',         label: 'Staff',         icon: '🏢' },
  { to: '/app/fees',          label: 'Fees',          icon: '💵' },
  { to: '/app/academic',      label: 'Academic',      icon: '📅' },
  { to: '/app/courses',       label: 'Courses',       icon: '📚' },
  { to: '/app/reports',       label: 'Reports',       icon: '📈' },
  { to: '/app/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/app/content',       label: 'Content',       icon: '🖊️' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">🏛️</span>
        <span className="logo-text">UNILAK Admin</span>
      </div>
      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              'sidebar-link' + (isActive ? ' active' : '')
            }
          >
            <span>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">Admin Panel</div>
    </aside>
  );
}
