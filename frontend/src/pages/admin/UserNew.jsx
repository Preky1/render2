import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUser } from '../../services/userService';

function UserForm({ initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    name: initialValues.name || '',
    email: initialValues.email || '',
    password: '',
    role: initialValues.role || 'student',
    active: initialValues.active !== undefined ? initialValues.active : true,
  });

  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Full Name</label>
        <input className="form-control" value={values.name} onChange={(e) => set('name', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Email</label>
        <input type="email" className="form-control" value={values.email} onChange={(e) => set('email', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Password</label>
        <input type="password" className="form-control" value={values.password} onChange={(e) => set('password', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Role</label>
        <select className="form-control" value={values.role} onChange={(e) => set('role', e.target.value)}>
          <option value="admin">Admin</option>
          <option value="student">Student</option>
          <option value="staff">Staff</option>
        </select>
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={values.active} onChange={(e) => set('active', e.target.checked)} />
          Active
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}

export default function UserNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await createUser(values);
      navigate('/app/users');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Add User</h2>
        <Link to="/app/users" className="btn btn-outline">Back to Users</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <UserForm onSubmit={handleSubmit} loading={loading} submitLabel="Create User" />
      </div>
    </div>
  );
}
