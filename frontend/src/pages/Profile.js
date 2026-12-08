import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  deleteAccount,
  deleteMyAvatar,
  getProfile,
  logout,
  updateProfile,
  uploadMyAvatar,
} from '../api';
import { Alert, Button, FormField } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import '../styles/ui.css';
import '../styles/admin.css';
import '../styles/profile.css';

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');

  const [pageLoading, setPageLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUserProfile = useCallback(async () => {
    setPageLoading(true);
    setLoadError('');
    try {
      const profileData = await getProfile();
      if (!profileData) return;

      setUser(profileData);
      setName(profileData.name || '');
      setEmail(profileData.email || '');
      setAvatar(profileData.avatar || '');
    } catch (err) {
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      setLoadError(err.message || 'Unable to load profile details.');
    } finally {
      setPageLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);

    try {
      const updates = {
        name: name.trim(),
        email: email.trim(),
        avatar: avatar.trim(),
      };

      if (password) {
        updates.password = password;
        updates.currentPassword = currentPassword;
      }

      const updatedUser = await updateProfile(updates);
      const mergedUser = { ...user, ...updates, ...(updatedUser || {}) };

      setUser(mergedUser);
      setName(mergedUser.name || '');
      setEmail(mergedUser.email || '');
      setAvatar(mergedUser.avatar || '');
      setCurrentPassword('');
      setPassword('');
      setIsEditing(false);
      setNotice('Profile updated successfully.');
    } catch (updateError) {
      if (updateError.status === 401) {
        navigate('/login');
        return;
      }
      setError(updateError.message || 'Unable to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setAvatar(user?.avatar || '');
    setCurrentPassword('');
    setPassword('');
    setError('');
    setIsEditing(false);
  };
  const handleAvatarChange = async (event) => {
  const input = event.currentTarget;
  const file = input.files?.[0];
  if (!file) return;

  setError('');
  setNotice('');

  if (file.size > 5 * 1024 * 1024) {
    setError('Image must be 5 MB or smaller.');
    input.value = '';
    return;
  }

  setAvatarSaving(true);
  try {
    const result = await uploadMyAvatar(file);
    setUser((current) =>
      current ? { ...current, avatar: result.user.avatar } : current
    );
    setNotice(result.warning || 'Profile photo updated.');
  } catch (uploadError) {
    if (uploadError.status === 401) {
      navigate('/');
      return;
    }
    setError(uploadError.message || 'Unable to upload profile photo.');
  } finally {
    setAvatarSaving(false);
    input.value = '';
  }
};

const handleAvatarDelete = async () => {
  setError('');
  setNotice('');
  setAvatarSaving(true);

  try {
    const result = await deleteMyAvatar();
    setUser((current) =>
      current ? { ...current, avatar: result.user.avatar } : current
    );
    setNotice('Profile photo deleted.');
  } catch (deleteError) {
    if (deleteError.status === 401) {
      navigate('/');
      return;
    }
    setError(deleteError.message || 'Unable to delete profile photo.');
  } finally {
    setAvatarSaving(false);
  }
};
  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setError('');
    setNotice('');

    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your account? This action cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/');
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete account. Please try again.');
      setDeleting(false);
    }
  };

  const getInitials = (fullName) => {
    if (!fullName) return 'U';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const formatJoinDate = (dateString) => {
    if (!dateString) return 'Active Member';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Active Member';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const roleLabel = (user?.role || 'student').toUpperCase();

  return (
    <div className="profile-page">
      <div className="container">
        {pageLoading ? (
          <Loading message="Loading your profile…" />
        ) : loadError ? (
          <ErrorState title="Failed to load profile" message={loadError} onRetry={loadUserProfile} />
        ) : (
          <>
            {/* Profile header card */}
            <section className="card profile-hero">
              <div className="profile-hero__body">
                <div className="profile-hero__identity">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name || 'User avatar'} className="avatar" />
                  ) : (
                    <div className="avatar" aria-hidden="true">
                      {getInitials(user?.name)}
                    </div>
                  )}

                  <div>
                    <h1 className="profile-hero__name">{user?.name || 'User Profile'}</h1>
                    <div className="profile-hero__tags">
                      {user?.id && <span className="chip chip--accent">Student ID: {user.id}</span>}
                      <span className="chip">{user?.email || '—'}</span>
                      <span className="pill pill--success">{roleLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="profile-hero__actions">
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setNotice('');
                        setIsEditing(true);
                      }}
                      disabled={deleting}
                      className="btn btn--primary"
                    >
                      Edit Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={deleting}
                    className="btn btn--outline"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </section>

            <Alert>{error}</Alert>
            <Alert variant="info">{notice}</Alert>

            {!isEditing ? (
              <>
                <div className="info-grid">
                  <div className="card">
                    <div className="info-tile__label">Full Name</div>
                    <div className="info-tile__value">{user?.name || '—'}</div>
                  </div>
                  <div className="card">
                    <div className="info-tile__label">Email Address</div>
                    <div className="info-tile__value">{user?.email || '—'}</div>
                  </div>
                  <div className="card">
                    <div className="info-tile__label">Student ID (Read-Only)</div>
                    <div className="info-tile__value">{user?.id || 'Not Assigned'}</div>
                  </div>
                  <div className="card">
                    <div className="info-tile__label">Member Since</div>
                    <div className="info-tile__value info-tile__value--success">
                      {formatJoinDate(user?.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Danger zone */}
                <div className="card danger-zone">
                  <div>
                    <p className="danger-zone__title">Account Management</p>
                    <p className="danger-zone__text">
                      Permanently remove your profile and all associated session data.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deleting}
                    className="btn btn--danger btn--sm"
                  >
                    {deleting ? 'Deleting Account…' : 'Delete Account'}
                  </button>
                </div>
              </>
            ) : (
              <div className="card profile-form">
                <h2>Edit Profile Information</h2>

                <form onSubmit={handleSave}>
                  <div className="form-field">
  <label className="form-label" htmlFor="avatarFile">Profile photo</label>
  <input
    id="avatarFile"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleAvatarChange}
    disabled={avatarSaving}
  />
  {avatarSaving && <span> Uploading…</span>}
  {user?.avatar && (
    <button
      type="button"
      onClick={handleAvatarDelete}
      disabled={avatarSaving}
      style={{ marginLeft: '12px' }}
    >
      Remove photo
    </button>
  )}
</div>
                  <FormField
                    id="studentIdReadOnly"
                    label="Student ID (Cannot be changed)"
                    type="text"
                    value={user?.id || 'Not Assigned'}
                    disabled
                  />

                  <FormField
                    id="name"
                    label="Full Name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    disabled={saving}
                    required
                  />

                  <FormField
                    id="avatar"
                    label="Avatar URL (Optional)"
                    type="url"
                    value={avatar}
                    onChange={(event) => setAvatar(event.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    disabled={saving}
                  />

                  <FormField
                    id="email"
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="example@domain.com"
                    autoComplete="email"
                    disabled={saving}
                    required
                  />

                  <FormField
                    id="currentPassword"
                    label="Current Password"
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    minLength={6}
                    disabled={saving}
                    required={Boolean(password)}
                  />

                  <FormField
                    id="newPassword"
                    label="New Password (Optional)"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Leave blank to keep current password"
                    autoComplete="new-password"
                    minLength={6}
                    disabled={saving}
                  />

                  <div className="profile-form__actions">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={saving}
                      className="btn btn--outline btn--lg"
                    >
                      Cancel
                    </button>
                    <div>
                      <Button type="submit" loading={saving} loadingText="Saving…">
                        Save Changes
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Profile;
