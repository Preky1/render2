import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchStudents, deleteStudent } from '../services/studentService';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import Modal from '../components/Modal.jsx';

function formatRwf(n) {
  return `${Number(n || 0).toLocaleString('en-US')} RWF`;
}

export default function Students() {
  const [students, setStudents] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStudents({ search, page, limit });
      setStudents(data.students);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const t = setTimeout(load, 300); // debounce search
    return () => clearTimeout(t);
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / limit));

  async function confirmDelete() {
    try {
      await deleteStudent(toDelete.id);
      setToDelete(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete student');
      setToDelete(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Students</h2>
        <Link to="/app/students/new" className="btn btn-primary">+ Add Student</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <input
            className="search-input"
            placeholder="Search by student ID, name or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        {loading && !students ? (
          <LoadingSpinner />
        ) : !students || students.length === 0 ? (
          <div className="empty-state">No students found. Add your first student.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Full Name</th>
                  <th>Program</th>
                  <th>Year</th>
                  <th>Total Paid</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="row-click" onClick={() => navigate(`/app/students/${s.id}`)}>
                    <td>{s.student_id}</td>
                    <td>{s.full_name}</td>
                    <td>{s.program}</td>
                    <td>{s.year}</td>
                    <td>{formatRwf(s.total_paid)}</td>
                    <td>
                      <span className={`badge ${s.payment_status === 'PAID' ? 'badge-paid' : 'badge-unpaid'}`}>
                        {s.payment_status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Link className="btn btn-outline btn-xs" to={`/app/students/${s.id}`}>View</Link>{' '}
                      <Link className="btn btn-outline btn-xs" to={`/app/students/${s.id}/edit`}>Edit</Link>{' '}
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

      <Modal open={!!toDelete} title="Delete Student" onClose={() => setToDelete(null)}>
        <p>
          Are you sure you want to delete <strong>{toDelete?.full_name}</strong>?
          All of their payment records will also be deleted. This cannot be undone.
        </p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
