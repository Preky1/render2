import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createSemester, getAcademicYears } from '../../services/academicService';

function SemesterForm({ academicYears, initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    academic_year_id: initialValues.academic_year_id || '',
    name: initialValues.name || '',
    start_date: initialValues.start_date ? initialValues.start_date.slice(0, 10) : '',
    end_date: initialValues.end_date ? initialValues.end_date.slice(0, 10) : '',
    is_current: initialValues.is_current || false,
  });
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Academic Year</label>
        <select className="form-control" value={values.academic_year_id} onChange={(e) => set('academic_year_id', e.target.value)} required>
          <option value="">Select Academic Year</option>
          {academicYears.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Semester Name</label>
        <input className="form-control" placeholder="e.g. Semester 1" value={values.name} onChange={(e) => set('name', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Start Date</label>
        <input type="date" className="form-control" value={values.start_date} onChange={(e) => set('start_date', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>End Date</label>
        <input type="date" className="form-control" value={values.end_date} onChange={(e) => set('end_date', e.target.value)} required />
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={values.is_current} onChange={(e) => set('is_current', e.target.checked)} />
          Set as current semester
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function SemesterNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [academicYears, setAcademicYears] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getAcademicYears().then((d) => setAcademicYears(d.academic_years)).catch(() => {});
  }, []);

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await createSemester(values);
      navigate('/app/academic');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create semester');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Add Semester</h2>
        <Link to="/app/academic" className="btn btn-outline">Back to Academic</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <SemesterForm academicYears={academicYears} onSubmit={handleSubmit} loading={loading} submitLabel="Create Semester" />
      </div>
    </div>
  );
}
