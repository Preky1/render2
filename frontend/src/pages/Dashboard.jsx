import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboardStats } from '../services/paymentService';
import StatsCard from '../components/StatsCard.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function formatRwf(n) {
  return `${Number(n || 0).toLocaleString('en-US')} RWF`;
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

  const { stats, recentPayments } = data;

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
      </div>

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
