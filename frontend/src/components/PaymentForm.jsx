import { useState, useEffect } from 'react';
import { fetchStudents } from '../services/studentService';

export default function PaymentForm({ initialValues = {}, onSubmit, loading = false, submitLabel = 'Save' }) {
  const [form, setForm] = useState({
    student_id: initialValues.student_id || '',
    amount: initialValues.amount || '',
    payment_reference: initialValues.payment_reference || '',
    payment_date: initialValues.payment_date ? initialValues.payment_date.slice(0, 10) : new Date().toISOString().slice(0, 10),
    status: initialValues.status || 'PENDING',
  });

  const [errors, setErrors] = useState({});
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    fetchStudents({ search: studentSearch, limit: 100 }).then((d) => setStudents(d.students));
  }, [studentSearch]);

  function validate() {
    const e = {};
    if (!form.student_id) e.student_id = 'Student is required';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) e.amount = 'Enter a valid positive amount';
    if (!form.payment_reference.trim()) e.payment_reference = 'Payment reference is required';
    if (!form.payment_date) e.payment_date = 'Payment date is required';
    if (!form.status) e.status = 'Status is required';
    return e;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    onSubmit({ ...form, student_id: Number(form.student_id), amount: Number(form.amount) });
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="student_search">Search Student</label>
        <input
          id="student_search"
          placeholder="Type to search students…"
          value={studentSearch}
          onChange={(e) => setStudentSearch(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="student_id">Student *</label>
        <select id="student_id" name="student_id" value={form.student_id} onChange={handleChange}>
          <option value="">— Select student —</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.student_id} – {s.full_name}
            </option>
          ))}
        </select>
        {errors.student_id && <span className="form-error">{errors.student_id}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="amount">Amount (RWF) *</label>
          <input id="amount" name="amount" type="number" min="1" step="any" value={form.amount} onChange={handleChange} />
          {errors.amount && <span className="form-error">{errors.amount}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="status">Status *</label>
          <select id="status" name="status" value={form.status} onChange={handleChange}>
            <option value="PAID">PAID</option>
            <option value="PENDING">PENDING</option>
          </select>
          {errors.status && <span className="form-error">{errors.status}</span>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="payment_reference">Payment Reference *</label>
        <input id="payment_reference" name="payment_reference" value={form.payment_reference} onChange={handleChange} placeholder="e.g. PAY-2024-0001" />
        {errors.payment_reference && <span className="form-error">{errors.payment_reference}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="payment_date">Payment Date *</label>
        <input id="payment_date" name="payment_date" type="date" value={form.payment_date} onChange={handleChange} />
        {errors.payment_date && <span className="form-error">{errors.payment_date}</span>}
      </div>

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
