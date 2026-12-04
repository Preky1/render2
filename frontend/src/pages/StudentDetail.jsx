import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchStudent } from '../services/studentService';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function formatRwf(n) {
  return `${Number(n || 0).toLocaleString('en-US')} RWF`;
}

export default function StudentDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchStudent(id)
      .then(setData)
      .catch(() => setError('Student not found'));
  }, [id]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <LoadingSpinner />;

  const { student, paymentSummary, payments } = data;
  const isPaid = paymentSummary.payment_status === 'PAID';

  return (
    <div>
      <div className="page-header">
        <h2>{student.full_name}</h2>
        <div>
          <Link to={`/app/students/${id}/edit`} className="btn btn-outline">Edit</Link>{' '}
          <Link to="/app/payments/new" className="btn btn-primary">+ Record Payment</Link>{' '}
          <Link to="/app/students" className="btn btn-outline">Back</Link>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header"><h3>Student Information</h3></div>
          <div className="detail-list">
            <div><span>Student ID</span><strong>{student.student_id}</strong></div>
            <div><span>Full Name</span><strong>{student.full_name}</strong></div>
            <div><span>Email</span><strong>{student.email}</strong></div>
            <div><span>Phone</span><strong>{student.phone}</strong></div>
            <div><span>Program</span><strong>{student.program}</strong></div>
            <div><span>Year</span><strong>Year {student.year}</strong></div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Payment Information</h3>
            <span className={`badge ${isPaid ? 'badge-paid' : 'badge-unpaid'}`}>{paymentSummary.payment_status}</span>
          </div>
          <div className="detail-list">
            <div><span>Total Paid</span><strong>{formatRwf(paymentSummary.total_paid)}</strong></div>
            <div><span>Number of Payments</span><strong>{paymentSummary.payment_count}</strong></div>
            <div>
              <span>Latest Payment</span>
              <strong>{paymentSummary.latest_payment_date ? paymentSummary.latest_payment_date.slice(0, 10) : '—'}</strong>
            </div>
            <div><span>Current Status</span><strong>{isPaid ? 'PAID' : 'UNPAID'}</strong></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Payment History</h3></div>
        {payments.length === 0 ? (
          <div className="empty-state">No payments recorded for this student.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Amount</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{formatRwf(p.amount)}</td>
                    <td>{p.payment_reference}</td>
                    <td>{p.payment_date ? p.payment_date.slice(0, 10) : '—'}</td>
                    <td>
                      <span className={`badge ${p.status === 'PAID' ? 'badge-paid' : 'badge-pending'}`}>{p.status}</span>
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
