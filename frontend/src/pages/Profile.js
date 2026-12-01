import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteAccount, getProfile, logout, updateProfile } from '../api';
import { Alert, Button, FormField } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import '../components/ui/ui.css';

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
    <div
      style={{
        minHeight: 'calc(100vh - 140px)',
        background: '#f5f6f8',
        color: '#1f2937',
        padding: '32px 24px 60px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        {pageLoading ? (
          <Loading message="Loading your profile…" />
        ) : loadError ? (
          <ErrorState title="Failed to load profile" message={loadError} onRetry={loadUserProfile} />
        ) : (
          <>
            {/* Profile Header Card */}
            <div
              style={{
                background: '#fff',
                borderRadius: '12px',
                boxShadow: '0 4px 20px rgb(0 0 0 / 5%)',
                border: '1px solid #e5e7eb',
                overflow: 'hidden',
                marginBottom: '24px',
              }}
            >
              <div
                style={{
                  height: '96px',
                  background: 'linear-gradient(135deg, #b83b00 0%, #8f2d00 100%)',
                }}
              />

              <div
                style={{
                  padding: '0 32px 28px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: '20px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '22px',
                    marginTop: '-48px',
                  }}
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name || 'User avatar'}
                      style={{
                        width: '112px',
                        height: '112px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '5px solid #fff',
                        boxShadow: '0 6px 18px rgb(0 0 0 / 12%)',
                        background: '#fff',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '112px',
                        height: '112px',
                        borderRadius: '50%',
                        background: '#b83b00',
                        color: '#fff',
                        border: '5px solid #fff',
                        boxShadow: '0 6px 18px rgb(0 0 0 / 12%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '38px',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(user?.name)}
                    </div>
                  )}

                  <div style={{ paddingTop: '52px' }}>
                    <h1
                      style={{
                        margin: '0 0 10px',
                        fontSize: '28px',
                        fontWeight: 700,
                        color: '#111827',
                      }}
                    >
                      {user?.name || 'User Profile'}
                    </h1>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        alignItems: 'center',
                      }}
                    >
                      {user?.id && (
                        <span
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            background: '#fff3ed',
                            color: '#b83b00',
                            border: '1px solid rgb(184 59 0 / 22%)',
                            fontSize: '13px',
                            fontWeight: 600,
                          }}
                        >
                          Student ID: {user.id}
                        </span>
                      )}

                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: '6px',
                          background: '#f5f6f8',
                          color: '#374151',
                          border: '1px solid #e5e7eb',
                          fontSize: '13px',
                          fontWeight: 500,
                        }}
                      >
                        {user?.email || '—'}
                      </span>

                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: '6px',
                          background: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        ● {roleLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    minWidth: '165px',
                    marginTop: '18px',
                  }}
                >
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setNotice('');
                        setIsEditing(true);
                      }}
                      disabled={deleting}
                      style={{
                        padding: '10px 18px',
                        borderRadius: '6px',
                        border: '1px solid #1f2937',
                        background: '#b83b00',
                        color: '#fff',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Edit Profile
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={deleting}
                    style={{
                      padding: '9px 18px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      background: '#fff',
                      color: '#1f2937',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>

            <Alert>{error}</Alert>
            <Alert variant="info">{notice}</Alert>

            {!isEditing ? (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '18px',
                    marginBottom: '24px',
                  }}
                >
                  <div
                    style={{
                      background: '#fff',
                      borderRadius: '10px',
                      padding: '22px 24px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#6b7280',
                        marginBottom: '6px',
                      }}
                    >
                      Full Name
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827' }}>
                      {user?.name || '—'}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#fff',
                      borderRadius: '10px',
                      padding: '22px 24px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#6b7280',
                        marginBottom: '6px',
                      }}
                    >
                      Email Address
                    </div>
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: '#111827',
                        wordBreak: 'break-all',
                      }}
                    >
                      {user?.email || '—'}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#fff',
                      borderRadius: '10px',
                      padding: '22px 24px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#6b7280',
                        marginBottom: '6px',
                      }}
                    >
                      Student ID (Read-Only)
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827' }}>
                      {user?.id || 'Not Assigned'}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#fff',
                      borderRadius: '10px',
                      padding: '22px 24px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#6b7280',
                        marginBottom: '6px',
                      }}
                    >
                      Member Since
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: '#047857' }}>
                      {formatJoinDate(user?.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Danger Zone */}
                <div
                  style={{
                    background: '#fff',
                    borderRadius: '10px',
                    padding: '18px 24px',
                    border: '1px solid #e5e7eb',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                      Account Management
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      Permanently remove your profile and all associated session data.
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deleting}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '6px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {deleting ? 'Deleting Account…' : 'Delete Account'}
                  </button>
                </div>
              </>
            ) : (
              <div
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  padding: '28px 32px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 20px rgb(0 0 0 / 5%)',
                  maxWidth: '600px',
                  margin: '0 auto',
                }}
              >
                <h2
                  style={{
                    margin: '0 0 20px',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#111827',
                  }}
                >
                  Edit Profile Information
                </h2>

                <form onSubmit={handleSave}>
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

                  <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={saving}
                      className="button"
                      style={{
                        flex: 1,
                        background: '#fff',
                        color: '#1f2937',
                        border: '1px solid #d1d5db',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <div style={{ flex: 1 }}>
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