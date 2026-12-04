import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getCourses, updateCourse } from '../../services/courseService';
import { getSemesters } from '../../services/academicService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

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
        <input className="form-control" value={values.code} onChange={(e) => set('code', e.target.value)} required />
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
        <select className="form-control" value={values.semester_id || ''} onChange={(e) => set('semester_id', e.target.value)}>
          <option value="">No Semester</option>
          {semesters.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.academic_year_name})</option>)}
        </select>
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

export default function CourseEdit() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getCourses({}), getSemesters({})])
      .then(([cd, sd]) => {
        const found = cd.courses.find((c) => String(c.id) === String(id));
        if (found) setCourse(found);
        else setError('Course not found');
        setSemesters(sd.semesters);
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(values) {
    setSaving(true);
    setError('');
    try {
      await updateCourse(id, values);
      navigate('/app/courses');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <h2>Edit Course</h2>
        <Link to="/app/courses" className="btn btn-outline">Back to Courses</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {course && <CourseForm semesters={semesters} initialValues={course} onSubmit={handleSubmit} loading={saving} submitLabel="Save Changes" />}
      </div>
    </div>
  );
}
