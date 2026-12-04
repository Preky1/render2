import { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

export default function StudentCourses() {
  const [courses, setCourses] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/student/courses')
      .then((r) => setCourses(r.data.courses || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load courses'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header"><h2>My Enrolled Courses</h2></div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {!courses || courses.length === 0 ? (
          <div className="empty-state">You are not enrolled in any courses yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Code</th><th>Title</th><th>Faculty</th><th>Credits</th><th>Status</th><th>Enrolled</th></tr>
              </thead>
              <tbody>
                {courses.map((c, i) => (
                  <tr key={i}>
                    <td><strong>{c.code}</strong></td>
                    <td>{c.title}</td>
                    <td>{c.faculty || '—'}</td>
                    <td>{c.credits}</td>
                    <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
                    <td>{c.enrolled_at ? c.enrolled_at.slice(0, 10) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
