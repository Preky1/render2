import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getFees, deleteFee } from '../../services/feeService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Modal from '../../components/Modal.jsx';

export default function Fees() {
  const [fees, setFees] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getFees({ program: search });
      setFees(data.fees);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load fee structures');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  async function confirmDelete() {
    try {
      await deleteFee(toDelete.id);
      setToDelete(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete');
      setToDelete(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Fee Structures</h2>
        <Link to="/app/fees/new" className="btn btn-primary">+ Add Fee</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <input className="search-input" placeholder="Search by program…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {loading && !fees ? <LoadingSpinner /> : !fees || fees.length === 0 ? (
          <div className="empty-state">No fee structures found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Program</th><th>Year</th><th>Academic Year</th><th>Amount (RWF)</th><th>Description</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {fees.map((f) => (
                  <tr key={f.id}>
                    <td>{f.program}</td>
                    <td>{f.year}</td>
                    <td>{f.academic_year}</td>
                    <td>{Number(f.amount).toLocaleString()}</td>
                    <td>{f.description || '—'}</td>
                    <td>
                      <Link className="btn btn-outline btn-xs" to={`/app/fees/${f.id}/edit`}>Edit</Link>{' '}
                      <button className="btn btn-danger btn-xs" onClick={() => setToDelete(f)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={!!toDelete} title="Delete Fee Structure" onClose={() => setToDelete(null)}>
        <p>Delete fee structure for <strong>{toDelete?.program}</strong> Year {toDelete?.year}?</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
