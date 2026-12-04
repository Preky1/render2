import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getFees, updateFee } from '../../services/feeService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function FeeForm({ initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    program: initialValues.program || '',
    year: initialValues.year || '',
    academic_year: initialValues.academic_year || '',
    amount: initialValues.amount || '',
    description: initialValues.description || '',
  });
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Program</label>
        <input className="form-control" value={values.program} onChange={(e) => set('program', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Year</label>
        <select className="form-control" value={values.year} onChange={(e) => set('year', e.target.value)} required>
          <option value="">Select Year</option>
          {[1,2,3,4,5,6,7,8].map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Academic Year</label>
        <input className="form-control" value={values.academic_year} onChange={(e) => set('academic_year', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Amount (RWF)</label>
        <input type="number" className="form-control" min="1" value={values.amount} onChange={(e) => set('amount', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Description</label>
        <textarea className="form-control" value={values.description} onChange={(e) => set('description', e.target.value)} rows={3} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function FeeEdit() {
  const { id } = useParams();
  const [fee, setFee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getFees({})
      .then((data) => {
        const found = data.fees.find((f) => String(f.id) === String(id));
        if (found) setFee(found);
        else setError('Fee structure not found');
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(values) {
    setSaving(true);
    setError('');
    try {
      await updateFee(id, values);
      navigate('/app/fees');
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
        <h2>Edit Fee Structure</h2>
        <Link to="/app/fees" className="btn btn-outline">Back to Fees</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {fee && <FeeForm initialValues={fee} onSubmit={handleSubmit} loading={saving} submitLabel="Save Changes" />}
      </div>
    </div>
  );
}
