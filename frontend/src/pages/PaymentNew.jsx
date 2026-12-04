import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PaymentForm from '../components/PaymentForm.jsx';
import { createPayment } from '../services/paymentService';

export default function PaymentNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await createPayment(values);
      navigate(`/app/payments`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create payment');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Record Payment</h2>
        <Link to="/app/payments" className="btn btn-outline">Back to Payments</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <PaymentForm onSubmit={handleSubmit} loading={loading} submitLabel="Save Payment" />
      </div>
    </div>
  );
}
