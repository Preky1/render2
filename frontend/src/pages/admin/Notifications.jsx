import { useEffect, useState } from 'react';
import { getAnnouncements, createAnnouncement, deleteAnnouncement } from '../../services/announcementService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Modal from '../../components/Modal.jsx';

export default function Notifications() {
  const [announcements, setAnnouncements] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', body: '', target_role: 'all' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await getAnnouncements();
      setAnnouncements(data.announcements);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await createAnnouncement(form);
      setForm({ title: '', body: '', target_role: 'all' });
      load();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create announcement');
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    try {
      await deleteAnnouncement(toDelete.id);
      setToDelete(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete');
      setToDelete(null);
    }
  }

  return (
    <div>
      <div className="page-header"><h2>Announcements & Notifications</h2></div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3>New Announcement</h3></div>
        {createError && <div className="alert alert-error">{createError}</div>}
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label>Title</label>
            <input className="form-control" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Message</label>
            <textarea className="form-control" rows={4} value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Target Audience</label>
            <select className="form-control" value={form.target_role} onChange={(e) => setForm((p) => ({ ...p, target_role: e.target.value }))}>
              <option value="all">All</option>
              <option value="student">Students Only</option>
              <option value="admin">Admins Only</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Sending…' : 'Send Announcement'}</button>
        </form>
      </div>

      <div className="card">
        <div className="card-header"><h3>All Announcements</h3></div>
        {loading && !announcements ? <LoadingSpinner /> : !announcements || announcements.length === 0 ? (
          <div className="empty-state">No announcements yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Title</th><th>Target</th><th>Created By</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {announcements.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.title}</strong><br /><small style={{ color: 'var(--muted)' }}>{a.body.slice(0, 60)}{a.body.length > 60 ? '…' : ''}</small></td>
                    <td><span className="badge">{a.target_role}</span></td>
                    <td>{a.created_by_name || '—'}</td>
                    <td>{a.created_at ? a.created_at.slice(0, 10) : '—'}</td>
                    <td><button className="btn btn-danger btn-xs" onClick={() => setToDelete(a)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!toDelete} title="Delete Announcement" onClose={() => setToDelete(null)}>
        <p>Delete announcement <strong>{toDelete?.title}</strong>?</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
