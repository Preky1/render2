import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div>
        <strong>Student Tax MIS</strong>
      </div>
      <div className="navbar-right">
        <span className="navbar-user">{user ? user.name : ''}</span>
        <button className="btn btn-outline btn-sm" onClick={logout}>
          Logout
        </button>
      </div>
    </header>
  );
}
