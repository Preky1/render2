import { useEffect, useState } from 'react';
import { getPaymentReports, getStudentReports, getOutstandingReport } from '../../services/reportService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function exportCSV(rows, columns, filename) {
  const header = columns.join(',');
  const body = rows.map((r) =>
    columns.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const [tab, setTab] = useState('payments');
  const [paymentData, setPaymentData] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [outstandingData, setOutstandingData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    const promises = [getPaymentReports(), getStudentReports(), getOutstandingReport()];
    Promise.all(promises)
      .then(([pd, sd, od]) => {
        setPaymentData(pd);
        setStudentData(sd);
        setOutstandingData(od);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header"><h2>Reports</h2></div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="adm-report-tabs">
        <button className={`adm-report-tab ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>Payments</button>
        <button className={`adm-report-tab ${tab === 'students' ? 'active' : ''}`} onClick={() => setTab('students')}>Students</button>
        <button className={`adm-report-tab ${tab === 'outstanding' ? 'active' : ''}`} onClick={() => setTab('outstanding')}>Outstanding</button>
      </div>

      {tab === 'payments' && paymentData && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>Payments by Program</h3></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Program</th><th>Payments</th><th>Amount (RWF)</th></tr></thead>
                <tbody>
                  {paymentData.by_program.map((r) => (
                    <tr key={r.program}><td>{r.program}</td><td>{r.total}</td><td>{Number(r.amount).toLocaleString()}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn btn-outline btn-sm adm-export-btn" onClick={() => exportCSV(paymentData.by_program, ['program', 'total', 'amount'], 'payments_by_program.csv')}>Export CSV</button>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>Payments by Status</h3></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Status</th><th>Count</th><th>Amount (RWF)</th></tr></thead>
                <tbody>
                  {paymentData.by_status.map((r) => (
                    <tr key={r.status}><td>{r.status}</td><td>{r.count}</td><td>{Number(r.amount).toLocaleString()}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn btn-outline btn-sm adm-export-btn" onClick={() => exportCSV(paymentData.by_status, ['status', 'count', 'amount'], 'payments_by_status.csv')}>Export CSV</button>
          </div>
        </div>
      )}

      {tab === 'students' && studentData && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>Students by Program</h3></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Program</th><th>Count</th></tr></thead>
                <tbody>
                  {studentData.by_program.map((r) => (
                    <tr key={r.program}><td>{r.program}</td><td>{r.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn btn-outline btn-sm adm-export-btn" onClick={() => exportCSV(studentData.by_program, ['program', 'count'], 'students_by_program.csv')}>Export CSV</button>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>Students by Faculty</h3></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Faculty</th><th>Count</th></tr></thead>
                <tbody>
                  {studentData.by_faculty.map((r) => (
                    <tr key={r.faculty}><td>{r.faculty}</td><td>{r.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn btn-outline btn-sm adm-export-btn" onClick={() => exportCSV(studentData.by_faculty, ['faculty', 'count'], 'students_by_faculty.csv')}>Export CSV</button>
          </div>
        </div>
      )}

      {tab === 'outstanding' && outstandingData && (
        <div className="card">
          <div className="card-header">
            <h3>Students with No Paid Payments</h3>
            <button className="btn btn-outline btn-sm" onClick={() => exportCSV(outstandingData.students, ['student_id', 'full_name', 'program', 'year', 'total_pending', 'last_payment_date'], 'outstanding.csv')}>Export CSV</button>
          </div>
          {outstandingData.students.length === 0 ? (
            <div className="empty-state">All students have at least one paid payment.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Student ID</th><th>Name</th><th>Program</th><th>Year</th><th>Pending (RWF)</th><th>Last Payment</th></tr></thead>
                <tbody>
                  {outstandingData.students.map((s) => (
                    <tr key={s.student_id}>
                      <td>{s.student_id}</td>
                      <td>{s.full_name}</td>
                      <td>{s.program}</td>
                      <td>{s.year}</td>
                      <td>{Number(s.total_pending).toLocaleString()}</td>
                      <td>{s.last_payment_date ? s.last_payment_date.slice(0, 10) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
