import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/student/dashboard', icon: '🏠', label: 'Dashboard' },
    { to: '/student/payments', icon: '💳', label: 'My Payments' },
    { to: '/student/profile', icon: '👤', label: 'My Profile' },
  ];

  return (
    <div className="student-portal-layout">
      {/* Top Bar */}
      <header className="student-topbar">
        <div className="student-topbar-left">
          <button
            className="student-menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>
          <div className="student-topbar-brand">
            <img src="/unilak-logo.png" alt="UNILAK" className="student-logo-img" onError={(e) => { e.target.style.display = 'none'; }} />
            <span className="student-topbar-title">UNILAK Student Portal</span>
          </div>
        </div>
        <div className="student-topbar-right">
          <span className="student-topbar-user">👋 {user?.name}</span>
          <button onClick={handleLogout} className="student-logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="student-portal-body">
        {/* Sidebar */}
        <aside className={`student-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="student-sidebar-header">
            <div className="student-sidebar-avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="student-sidebar-info">
              <div className="student-sidebar-name">{user?.name}</div>
              <div className="student-sidebar-role">Student</div>
            </div>
          </div>

          <nav className="student-sidebar-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `student-nav-item ${isActive ? 'active' : ''}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <span className="student-nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="student-sidebar-footer">
            <button onClick={handleLogout} className="student-sidebar-logout">
              🚪 Sign Out
            </button>
          </div>
        </aside>

        {/* Overlay */}
        {sidebarOpen && (
          <div
            className="student-sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="student-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
