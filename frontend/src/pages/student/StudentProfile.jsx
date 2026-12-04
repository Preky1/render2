import { useEffect, useState } from 'react';
import { getMyProfile } from '../../services/studentPortalService';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function StudentProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getMyProfile();
      setProfile(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="error-message">{error}</div>;
  if (!profile) return null;

  return (
    <div className="student-profile-page">
      <h1>My Profile</h1>

      {/* Profile card */}
      <div className="profile-card">
        <div className="profile-avatar">
          {profile.full_name?.charAt(0).toUpperCase()}
        </div>
        <div className="profile-name">{profile.full_name}</div>
        <div className="profile-id">{profile.student_id}</div>
      </div>

      {/* Profile details */}
      <div className="profile-details-grid">
        <div className="profile-section">
          <h3>Personal Information</h3>
          <div className="profile-field">
            <span className="field-label">Full Name</span>
            <span className="field-value">{profile.full_name}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Email</span>
            <span className="field-value">{profile.email}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Phone</span>
            <span className="field-value">{profile.phone}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Login Email</span>
            <span className="field-value">{user?.email}</span>
          </div>
        </div>

        <div className="profile-section">
          <h3>Academic Information</h3>
          <div className="profile-field">
            <span className="field-label">Student ID</span>
            <span className="field-value">{profile.student_id}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Program</span>
            <span className="field-value">{profile.program}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Year of Study</span>
            <span className="field-value">Year {profile.year}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Campus</span>
            <span className="field-value">{profile.campus || 'Main Campus'}</span>
          </div>
          {profile.faculty && (
            <div className="profile-field">
              <span className="field-label">Faculty</span>
              <span className="field-value">{profile.faculty}</span>
            </div>
          )}
          {profile.option_field && (
            <div className="profile-field">
              <span className="field-label">Option</span>
              <span className="field-value">{profile.option_field}</span>
            </div>
          )}
        </div>
      </div>

      <div className="profile-hint">
        To update your profile, please contact the university administration.
      </div>
    </div>
  );
}
