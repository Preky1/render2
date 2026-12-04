import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getAcademicYears, updateAcademicYear } from '../../services/academicService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function AcademicYearForm({ initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    name: initialValues.name || '',
    start_date: initialValues.start_date ? initialValues.start_date.slice(0, 10) : '',
    end_date: initialValues.end_date ? initialValues.end_date.slice(0, 10) : '',
    is_current: initialValues.is_current || false,
  });
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Name</label>
        <input className="form-control" value={values.name} onChange={(e) => set('name', e.target.value)} required />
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
          Set as current academic year
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function AcademicYearEdit() {
  const { id } = useParams();
  const [year, setYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getAcademicYears()
      .then((data) => {
        const found = data.academic_years.find((y) => String(y.id) === String(id));
        if (found) setYear(found);
        else setError('Academic year not found');
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(values) {
    setSaving(true);
    setError('');
    try {
      await updateAcademicYear(id, values);
      navigate('/app/academic');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <h2>Edit Academic Year</h2>
        <Link to="/app/academic" className="btn btn-outline">Back to Academic</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {year && <AcademicYearForm initialValues={year} onSubmit={handleSubmit} loading={saving} submitLabel="Save Changes" />}
      </div>
    </div>
  );
}
