import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchPayments, deletePayment } from '../services/paymentService';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import Modal from '../components/Modal.jsx';

function formatRwf(n) {
  return `${Number(n || 0).toLocaleString('en-US')} RWF`;
}

export default function Payments() {
  const [payments, setPayments] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const limit = 20;

  const load = useCallback(async () => {
    try {
      const data = await fetchPayments({ search, status, page, limit });
      setPayments(data.payments);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments');
    }
  }, [search, status, page]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / limit));

  async function confirmDelete() {
    try {
      await deletePayment(toDelete.id);
      setToDelete(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete payment');
      setToDelete(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Payments</h2>
        <Link to="/app/payments/new" className="btn btn-primary">+ Record Payment</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <input
            className="search-input"
            placeholder="Search by student ID, name or reference…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="status-filter">
            <option value="">All statuses</option>
            <option value="PAID">PAID</option>
            <option value="PENDING">PENDING</option>
          </select>
        </div>

        {!payments ? (
          <LoadingSpinner />
        ) : payments.length === 0 ? (
          <div className="empty-state">No payments found.</div>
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.student_name}</td>
                    <td>{p.student_code}</td>
                    <td>{formatRwf(p.amount)}</td>
                    <td>{p.payment_reference}</td>
                    <td>{p.payment_date ? p.payment_date.slice(0, 10) : '—'}</td>
                    <td>
                      <span className={`badge ${p.status === 'PAID' ? 'badge-paid' : 'badge-pending'}`}>{p.status}</span>
                    </td>
                    <td>
                      <button className="btn btn-danger btn-xs" onClick={() => setToDelete(p)}>Delete</button>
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

      <Modal open={!!toDelete} title="Delete Payment" onClose={() => setToDelete(null)}>
        <p>
          Are you sure you want to delete payment{' '}
          <strong>{toDelete?.payment_reference}</strong>? This cannot be undone.
        </p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
