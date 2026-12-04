import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getStaff, deleteStaff } from '../../services/staffService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Modal from '../../components/Modal.jsx';

export default function Staff() {
  const [staff, setStaff] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStaff({ search, page, limit });
      setStaff(data.staff);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / limit));

  async function confirmDelete() {
    try {
      await deleteStaff(toDelete.id);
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
        <h2>Staff Management</h2>
        <Link to="/app/staff/new" className="btn btn-primary">+ Add Staff</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <input className="search-input" placeholder="Search by ID, name or email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {loading && !staff ? <LoadingSpinner /> : !staff || staff.length === 0 ? (
          <div className="empty-state">No staff found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Staff ID</th><th>Full Name</th><th>Department</th><th>Position</th><th>Faculty</th><th>Email</th><th>Actions</th></tr></thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td>{s.staff_id}</td>
                    <td>{s.full_name}</td>
                    <td>{s.department || '—'}</td>
                    <td>{s.position || '—'}</td>
                    <td>{s.faculty || '—'}</td>
                    <td>{s.email}</td>
                    <td>
                      <Link className="btn btn-outline btn-xs" to={`/app/staff/${s.id}/edit`}>Edit</Link>{' '}
                      <button className="btn btn-danger btn-xs" onClick={() => setToDelete(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="pagination">
            <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      <Modal open={!!toDelete} title="Delete Staff" onClose={() => setToDelete(null)}>
        <p>Delete <strong>{toDelete?.full_name}</strong>? Their user account (if any) will not be deleted.</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
