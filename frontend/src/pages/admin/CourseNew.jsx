import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createCourse } from '../../services/courseService';
import { getSemesters } from '../../services/academicService';

function CourseForm({ semesters, initialValues = {}, onSubmit, loading, submitLabel }) {
  const [values, setValues] = useState({
    code: initialValues.code || '',
    title: initialValues.title || '',
    faculty: initialValues.faculty || '',
    program: initialValues.program || '',
    year: initialValues.year || '',
    credits: initialValues.credits || '',
    semester_id: initialValues.semester_id || '',
  });
  const set = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(values); }}>
      <div className="form-group">
        <label>Course Code</label>
        <input className="form-control" placeholder="e.g. CS101" value={values.code} onChange={(e) => set('code', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Title</label>
        <input className="form-control" value={values.title} onChange={(e) => set('title', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Faculty</label>
        <input className="form-control" value={values.faculty} onChange={(e) => set('faculty', e.target.value)} />
      </div>
      <div className="form-group">
        <label>Program</label>
        <input className="form-control" value={values.program} onChange={(e) => set('program', e.target.value)} />
      </div>
      <div className="form-group">
        <label>Year</label>
        <select className="form-control" value={values.year} onChange={(e) => set('year', e.target.value)}>
          <option value="">Any Year</option>
          {[1,2,3,4,5,6,7,8].map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Credits</label>
        <input type="number" className="form-control" min="1" value={values.credits} onChange={(e) => set('credits', e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Semester</label>
        <select className="form-control" value={values.semester_id} onChange={(e) => set('semester_id', e.target.value)}>
          <option value="">No Semester</option>
          {semesters.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.academic_year_name})</option>)}
        </select>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function CourseNew() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [semesters, setSemesters] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getSemesters({}).then((d) => setSemesters(d.semesters)).catch(() => {});
  }, []);

  async function handleSubmit(values) {
    setLoading(true);
    setError('');
    try {
      await createCourse(values);
      navigate('/app/courses');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create course');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Add Course</h2>
        <Link to="/app/courses" className="btn btn-outline">Back to Courses</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <CourseForm semesters={semesters} onSubmit={handleSubmit} loading={loading} submitLabel="Create Course" />
      </div>
    </div>
  );
}
