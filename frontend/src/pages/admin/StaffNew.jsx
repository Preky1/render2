import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createStaff } from '../../services/staffService';

function StaffForm({ initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    staff_id: initialValues.staff_id || '',
    full_name: initialValues.full_name || '',
    email: initialValues.email || '',
    phone: initialValues.phone || '',
    department: initialValues.department || '',
    position: initialValues.position || '',
    faculty: initialValues.faculty || '',
    user_id: initialValues.user_id || '',
  });
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Staff ID</label>
        <input className="form-control" placeholder="e.g. STAFF001" value={values.staff_id} onChange={(e) => set('staff_id', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Full Name</label>
        <input className="form-control" value={values.full_name} onChange={(e) => set('full_name', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Email</label>
        <input type="email" className="form-control" value={values.email} onChange={(e) => set('email', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Phone</label>
        <input className="form-control" value={values.phone} onChange={(e) => set('phone', e.target.value)} />
      </div>
      <div className="form-group">
        <label>Department</label>
        <input className="form-control" value={values.department} onChange={(e) => set('department', e.target.value)} />
      </div>
      <div className="form-group">
        <label>Position</label>
        <input className="form-control" value={values.position} onChange={(e) => set('position', e.target.value)} />
      </div>
      <div className="form-group">
        <label>Faculty</label>
        <input className="form-control" value={values.faculty} onChange={(e) => set('faculty', e.target.value)} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function StaffNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await createStaff(values);
      navigate('/app/staff');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create staff member');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Add Staff Member</h2>
        <Link to="/app/staff" className="btn btn-outline">Back to Staff</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <StaffForm onSubmit={handleSubmit} loading={loading} submitLabel="Create Staff Member" />
      </div>
    </div>
  );
}
