import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import StudentForm from '../components/StudentForm.jsx';
import { createStudent } from '../services/studentService';

export default function StudentNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      const student = await createStudent(values);
      navigate(`/app/students/${student.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create student');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Add Student</h2>
        <Link to="/app/students" className="btn btn-outline">Back to Students</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <StudentForm onSubmit={handleSubmit} loading={loading} submitLabel="Create Student" showAccountCreation />
      </div>
    </div>
  );
}
