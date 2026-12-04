import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getUsers, updateUser, resetPassword } from '../../services/userService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function UserForm({ initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    name: initialValues.name || '',
    email: initialValues.email || '',
    role: initialValues.role || 'student',
    active: initialValues.active !== undefined ? initialValues.active : true,
  });

  useEffect(() => {
    setValues({
      name: initialValues.name || '',
      email: initialValues.email || '',
      role: initialValues.role || 'student',
      active: initialValues.active !== undefined ? initialValues.active : true,
    });
  }, [initialValues.id]);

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

export default function UserEdit() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getUsers({ search: '', page: 1, limit: 100 })
      .then((data) => {
        const found = data.users.find((u) => String(u.id) === String(id));
        if (found) setUser(found);
        else setError('User not found');
      })
      .catch(() => setError('Failed to load user'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(values) {
    setSaving(true);
    setError('');
    try {
      await updateUser(id, values);
      navigate('/app/users');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    if (!newPwd) return;
    try {
      await resetPassword(id, newPwd);
      setNewPwd('');
      setPwdMsg('Password reset successfully');
    } catch (err) {
      setPwdMsg(err.response?.data?.message || 'Failed to reset password');
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <h2>Edit User</h2>
        <Link to="/app/users" className="btn btn-outline">Back to Users</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {user && <UserForm initialValues={user} onSubmit={handleSubmit} loading={saving} submitLabel="Save Changes" />}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12 }}>Reset Password</h3>
        {pwdMsg && <div className="alert alert-success">{pwdMsg}</div>}
        <form onSubmit={handleReset} style={{ display: 'flex', gap: 10 }}>
          <input
            type="password"
            className="form-control"
            placeholder="New password"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
          />
          <button type="submit" className="btn btn-outline">Reset</button>
        </form>
      </div>
    </div>
  );
}
