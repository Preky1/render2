import { useEffect, useState } from 'react';
import { getMyPayments } from '../../services/studentPortalService';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function StudentPayments() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await getMyPayments();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="error-message">{error}</div>;
  if (!data) return null;

  const { payments, summary } = data;

  return (
    <div className="student-payments-page">
      <h1>My Payments</h1>

      {/* Summary cards */}
      <div className="student-payments-summary">
        <div className="student-stat-card stat-green">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-label">Total Paid</div>
            <div className="stat-value">RWF {summary.total_paid.toLocaleString()}</div>
          </div>
        </div>

        <div className="student-stat-card stat-orange">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-label">Total Pending</div>
            <div className="stat-value">RWF {summary.total_pending.toLocaleString()}</div>
          </div>
        </div>

        <div className="student-stat-card stat-blue">
          <div className="stat-icon">📋</div>
          <div className="stat-content">
            <div className="stat-label">Total Payments</div>
            <div className="stat-value">{summary.payment_count}</div>
          </div>
        </div>
      </div>

      {/* Payments table */}
      {payments.length === 0 ? (
        <div className="student-empty-state">
          <p>No payments recorded yet.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="student-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Amount (RWF)</th>
                <th>Payment Date</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.payment_reference}</td>
                  <td>{payment.amount.toLocaleString()}</td>
                  <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                  <td>
                    <span className={`status-badge status-${payment.status.toLowerCase()}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
