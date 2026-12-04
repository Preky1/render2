import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAcademicYears, deleteAcademicYear, getSemesters, deleteSemester } from '../../services/academicService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Modal from '../../components/Modal.jsx';

export default function Academic() {
  const [years, setYears] = useState(null);
  const [semesters, setSemesters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toDeleteYear, setToDeleteYear] = useState(null);
  const [toDeleteSem, setToDeleteSem] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [yd, sd] = await Promise.all([getAcademicYears(), getSemesters({})]);
      setYears(yd.academic_years);
      setSemesters(sd.semesters);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function confirmDeleteYear() {
    try { await deleteAcademicYear(toDeleteYear.id); setToDeleteYear(null); load(); }
    catch (err) { setError(err.response?.data?.message || 'Failed to delete'); setToDeleteYear(null); }
  }

  async function confirmDeleteSem() {
    try { await deleteSemester(toDeleteSem.id); setToDeleteSem(null); load(); }
    catch (err) { setError(err.response?.data?.message || 'Failed to delete'); setToDeleteSem(null); }
  }

  if (loading && !years) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <h2>Academic Years & Semesters</h2>
        <Link to="/app/academic/years/new" className="btn btn-primary">+ Add Academic Year</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="card-header"><h3>Academic Years</h3></div>
        {!years || years.length === 0 ? (
          <div className="empty-state">No academic years found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Start</th><th>End</th><th>Current</th><th>Actions</th></tr></thead>
              <tbody>
                {years.map((y) => (
                  <tr key={y.id}>
                    <td>{y.name}</td>
                    <td>{y.start_date ? y.start_date.slice(0, 10) : '—'}</td>
                    <td>{y.end_date ? y.end_date.slice(0, 10) : '—'}</td>
                    <td>{y.is_current ? <span className="badge badge-active">Current</span> : '—'}</td>
                    <td>
                      <Link className="btn btn-outline btn-xs" to={`/app/academic/years/${y.id}/edit`}>Edit</Link>{' '}
                      <button className="btn btn-danger btn-xs" onClick={() => setToDeleteYear(y)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h3>Semesters</h3>
          <Link to="/app/academic/semesters/new" className="btn btn-primary btn-sm">+ Add Semester</Link>
        </div>
        {!semesters || semesters.length === 0 ? (
          <div className="empty-state">No semesters found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Academic Year</th><th>Start</th><th>End</th><th>Current</th><th>Actions</th></tr></thead>
              <tbody>
                {semesters.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.academic_year_name || '—'}</td>
                    <td>{s.start_date ? s.start_date.slice(0, 10) : '—'}</td>
                    <td>{s.end_date ? s.end_date.slice(0, 10) : '—'}</td>
                    <td>{s.is_current ? <span className="badge badge-active">Current</span> : '—'}</td>
                    <td>
                      <Link className="btn btn-outline btn-xs" to={`/app/academic/semesters/${s.id}/edit`}>Edit</Link>{' '}
                      <button className="btn btn-danger btn-xs" onClick={() => setToDeleteSem(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!toDeleteYear} title="Delete Academic Year" onClose={() => setToDeleteYear(null)}>
        <p>Delete academic year <strong>{toDeleteYear?.name}</strong>? All related semesters will also be deleted.</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDeleteYear(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDeleteYear}>Delete</button>
        </div>
      </Modal>

      <Modal open={!!toDeleteSem} title="Delete Semester" onClose={() => setToDeleteSem(null)}>
        <p>Delete semester <strong>{toDeleteSem?.name}</strong>?</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDeleteSem(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDeleteSem}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
