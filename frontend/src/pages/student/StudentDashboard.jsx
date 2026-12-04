import { useEffect, useState } from 'react';
import { getMyDashboard } from '../../services/studentPortalService';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function StudentDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    api.get('/api/student/announcements').then((r) => setAnnouncements(r.data.announcements || [])).catch(() => {});
  }, []);

  useEffect(() => {
    api.get('/api/student/courses').then((r) => setCourses(r.data.courses || [])).catch(() => {});
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getMyDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="error-message">{error}</div>;
  if (!dashboard) return null;

  const { student, payments, recent_payments } = dashboard;

  return (
    <div className="student-dashboard-page">
      {/* Announcement banner */}
      {announcements.length > 0 && (
        <div className="adm-announcement-list">
          {announcements.slice(0, 3).map((a) => (
            <div key={a.id} className="adm-announcement-banner">
              <span className="adm-announcement-banner-icon">📢</span>
              <div>
                <div className="adm-announcement-banner-title">{a.title}</div>
                <div className="adm-announcement-banner-body">{a.body}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Welcome banner */}
      <div className="student-welcome-banner">
        <h1>Welcome, {student.full_name}!</h1>
        <p>Student ID: {student.student_id}</p>
      </div>

      {/* Quick stats */}
      <div className="student-stats-grid">
        <div className="student-stat-card stat-blue">
          <div className="stat-icon">📚</div>
          <div className="stat-content">
            <div className="stat-label">Program</div>
            <div className="stat-value">{student.program}</div>
          </div>
        </div>

        <div className="student-stat-card stat-green">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-label">Total Paid</div>
            <div className="stat-value">RWF {payments.total_paid.toLocaleString()}</div>
          </div>
        </div>

        <div className="student-stat-card stat-orange">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-label">Pending</div>
            <div className="stat-value">RWF {payments.total_pending.toLocaleString()}</div>
          </div>
        </div>

        <div className="student-stat-card stat-purple">
          <div className="stat-icon">🎓</div>
          <div className="stat-content">
            <div className="stat-label">Year</div>
            <div className="stat-value">Year {student.year}</div>
          </div>
        </div>
      </div>

      {/* Grid cards inspired by mis.html */}
      <div className="student-cards-grid">
        <div className="student-card">
          <div className="student-card-header">
            <h3>🏫 My Classes</h3>
          </div>
          <div className="student-card-body">
            <p>Faculty: {student.faculty || 'Not assigned'}</p>
            <p>Campus: {student.campus || 'Main Campus'}</p>
            <p>Option: {student.option_field || 'N/A'}</p>
          </div>
        </div>

        <div className="student-card">
          <div className="student-card-header">
            <h3>💳 Payments</h3>
          </div>
          <div className="student-card-body">
            <p>Total Payments: {payments.payment_count}</p>
            <p>Paid: RWF {payments.total_paid.toLocaleString()}</p>
            <p>Pending: RWF {payments.total_pending.toLocaleString()}</p>
          </div>
        </div>

        <div className="student-card">
          <div className="student-card-header">
            <h3>📚 My Courses</h3>
          </div>
          <div className="student-card-body">
            {courses.length === 0 ? (
              <p>No courses enrolled yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {courses.slice(0, 4).map((c, i) => (
                  <li key={i} style={{ marginBottom: 6, fontSize: 13 }}>
                    <strong>{c.code}</strong> — {c.title}
                    <span className={`badge badge-${c.status}`} style={{ marginLeft: 8 }}>{c.status}</span>
                  </li>
                ))}
                {courses.length > 4 && <li style={{ color: 'var(--muted)', fontSize: 12 }}>+{courses.length - 4} more</li>}
              </ul>
            )}
          </div>
        </div>

        <div className="student-card">
          <div className="student-card-header">
            <h3>📊 Reports</h3>
          </div>
          <div className="student-card-body">
            <p>Academic reports and transcripts will be available soon.</p>
          </div>
        </div>

        <div className="student-card">
          <div className="student-card-header">
            <h3>📝 Requests</h3>
          </div>
          <div className="student-card-body">
            <p>Submit and track administrative requests (coming soon).</p>
          </div>
        </div>
      </div>

      {/* Recent payments table */}
      {recent_payments && recent_payments.length > 0 && (
        <div className="student-recent-section">
          <h2>Recent Payments</h2>
          <div className="table-responsive">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Amount (RWF)</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent_payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.payment_reference}</td>
                    <td>{payment.amount.toLocaleString()}</td>
                    <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                    <td>
                      <span className={`status-badge status-${payment.status.toLowerCase()}`}>
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
