import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import StudentForm from '../components/StudentForm.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { fetchStudent, updateStudent } from '../services/studentService';

export default function StudentEdit() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchStudent(id)
      .then((d) => setStudent(d.student))
      .catch(() => setError('Student not found'));
  }, [id]);

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await updateStudent(id, values);
      navigate(`/app/students/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update student');
    } finally {
      setLoading(false);
    }
  }

  if (error && !student) return <div className="alert alert-error">{error}</div>;
  if (!student) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <h2>Edit Student</h2>
        <Link to={`/app/students/${id}`} className="btn btn-outline">Back to Details</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <StudentForm
          key={student.id}
          initialValues={student}
          onSubmit={handleSubmit}
          loading={loading}
          submitLabel="Save Changes"
        />
      </div>
    </div>
  );
}
