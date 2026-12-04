import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getCourses, deleteCourse } from '../../services/courseService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Modal from '../../components/Modal.jsx';

export default function Courses() {
  const [courses, setCourses] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCourses(search ? { faculty: search } : {});
      setCourses(data.courses);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load courses');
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
      await deleteCourse(toDelete.id);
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
        <h2>Courses</h2>
        <Link to="/app/courses/new" className="btn btn-primary">+ Add Course</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <input className="search-input" placeholder="Search by faculty…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {loading && !courses ? <LoadingSpinner /> : !courses || courses.length === 0 ? (
          <div className="empty-state">No courses found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Title</th><th>Faculty</th><th>Program</th><th>Year</th><th>Credits</th><th>Enrolled</th><th>Actions</th></tr></thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.code}</strong></td>
                    <td>{c.title}</td>
                    <td>{c.faculty || '—'}</td>
                    <td>{c.program || '—'}</td>
                    <td>{c.year || '—'}</td>
                    <td>{c.credits}</td>
                    <td>{c.enrollment_count}</td>
                    <td>
                      <Link className="btn btn-outline btn-xs" to={`/app/courses/${c.id}/edit`}>Edit</Link>{' '}
                      <button className="btn btn-danger btn-xs" onClick={() => setToDelete(c)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={!!toDelete} title="Delete Course" onClose={() => setToDelete(null)}>
        <p>Delete course <strong>{toDelete?.code} – {toDelete?.title}</strong>?</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
