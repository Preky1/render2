import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboardStats } from '../services/paymentService';
import StatsCard from '../components/StatsCard.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function formatRwf(n) {
  return `${Number(n || 0).toLocaleString('en-US')} RWF`;
}

function timeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats()
      .then(setData)
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <LoadingSpinner />;

  const { stats, recentPayments, activityFeed } = data;

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
        <Link to="/app/students/new" className="btn btn-primary">+ Add Student</Link>
      </div>

      <div className="stats-grid">
        <StatsCard title="Total Students" value={stats.total_students} />
        <StatsCard title="Paid Students" value={stats.paid_students} tone="green" />
        <StatsCard title="Unpaid Students" value={stats.unpaid_students} tone="red" />
        <StatsCard title="Total Payments" value={stats.total_payments} />
        <StatsCard title="Amount Collected" value={formatRwf(stats.total_collected)} tone="blue" />
        <StatsCard title="Total Users" value={stats.total_users} />
        <StatsCard title="Staff Members" value={stats.total_staff} />
        <StatsCard title="Announcements" value={stats.active_announcements} />
        {stats.current_academic_year && (
          <StatsCard title="Current Academic Year" value={stats.current_academic_year} tone="blue" />
        )}
      </div>

      <div className="adm-quick-actions" style={{ marginTop: 20 }}>
        <Link to="/app/users" className="adm-quick-action-card">
          <span className="adm-quick-action-icon">👥</span>
          Manage Users
        </Link>
        <Link to="/app/fees" className="adm-quick-action-card">
          <span className="adm-quick-action-icon">💵</span>
          Fee Structures
        </Link>
        <Link to="/app/reports" className="adm-quick-action-card">
          <span className="adm-quick-action-icon">📈</span>
          View Reports
        </Link>
        <Link to="/app/courses" className="adm-quick-action-card">
          <span className="adm-quick-action-icon">📚</span>
          Courses
        </Link>
      </div>

      {activityFeed && activityFeed.length > 0 && (
        <div className="card" style={{ marginTop: 20, marginBottom: 20 }}>
          <div className="card-header"><h3>Recent Activity</h3></div>
          <div className="adm-activity-feed">
            {activityFeed.map((item, i) => (
              <div key={i} className="adm-activity-item">
                <span className="adm-activity-icon">{item.type === 'student' ? '🎓' : '💳'}</span>
                <span className="adm-activity-label">
                  <strong>{item.action}</strong> — {item.label}
                </span>
                <span className="adm-activity-time">{timeAgo(item.ts)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3>Recent Payments</h3>
          <Link to="/app/payments/new" className="btn btn-outline btn-sm">+ Record Payment</Link>
        </div>

        {recentPayments.length === 0 ? (
          <div className="empty-state">No payments recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Amount</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.student_name}</td>
                    <td>{p.student_code}</td>
                    <td>{formatRwf(p.amount)}</td>
                    <td>{p.payment_reference}</td>
                    <td>{p.payment_date ? p.payment_date.slice(0, 10) : '—'}</td>
                    <td>
                      <span className={`badge ${p.status === 'PAID' ? 'badge-paid' : 'badge-pending'}`}>
                        {p.status}
                      </span>
                    </td>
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
