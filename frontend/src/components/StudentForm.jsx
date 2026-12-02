import { useState } from 'react';

const PROGRAMS = [
  'Computer Science',
  'Business Administration',
  'Accounting',
  'Civil Engineering',
  'Electrical Engineering',
  'Medicine',
  'Nursing',
  'Law',
  'Education',
  'Agriculture',
  'Other',
];

const YEARS = [1, 2, 3, 4, 5, 6];

export default function StudentForm({ initialValues = {}, onSubmit, loading = false, submitLabel = 'Save' }) {
  const [form, setForm] = useState({
    student_id: initialValues.student_id || '',
    full_name: initialValues.full_name || '',
    email: initialValues.email || '',
    phone: initialValues.phone || '',
    program: initialValues.program || '',
    year: initialValues.year || 1,
  });

  const [errors, setErrors] = useState({});

  function validate() {
    const e = {};
    if (!form.student_id.trim()) e.student_id = 'Student ID is required';
    if (!form.full_name.trim()) e.full_name = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.phone.trim()) e.phone = 'Phone number is required';
    if (!form.program) e.program = 'Program is required';
    if (!form.year) e.year = 'Year is required';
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
    if (Object.keys(e2).length) {
      setErrors(e2);
      return;
    }
    onSubmit({ ...form, year: Number(form.year) });
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="student_id">Student ID *</label>
        <input id="student_id" name="student_id" value={form.student_id} onChange={handleChange} />
        {errors.student_id && <span className="form-error">{errors.student_id}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="full_name">Full Name *</label>
        <input id="full_name" name="full_name" value={form.full_name} onChange={handleChange} />
        {errors.full_name && <span className="form-error">{errors.full_name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="email">Email *</label>
        <input id="email" name="email" type="email" value={form.email} onChange={handleChange} />
        {errors.email && <span className="form-error">{errors.email}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="phone">Phone *</label>
        <input id="phone" name="phone" value={form.phone} onChange={handleChange} />
        {errors.phone && <span className="form-error">{errors.phone}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="program">Program *</label>
          <select id="program" name="program" value={form.program} onChange={handleChange}>
            <option value="">— Select program —</option>
            {PROGRAMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {errors.program && <span className="form-error">{errors.program}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="year">Year *</label>
          <select id="year" name="year" value={form.year} onChange={handleChange}>
            {YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>
          {errors.year && <span className="form-error">{errors.year}</span>}
        </div>
      </div>

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
