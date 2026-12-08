import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  deleteAccount,
  deleteMyAvatar,
  getImageUrl,
  getProfile,
  logout,
  updateProfile,
  uploadMyAvatar,
} from '../api';
import { Alert, Button, FormField } from '../components/ui';
import '../components/ui/ui.css';

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');

  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadUserProfile = async () => {
      try {
        const profileData = await getProfile();
        if (!isMounted || !profileData) return;

        setUser(profileData);
        setName(profileData.name || '');
        setEmail(profileData.email || '');
      } catch (loadError) {
        if (!isMounted) return;
        if (loadError.status === 401) {
          navigate('/');
          return;
        }
        setError(loadError.message || 'Unable to load profile details.');
      } finally {
        if (isMounted) setPageLoading(false);
      }
    };

    loadUserProfile();
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);

    try {
      const updates = {
        name: name.trim(),
        email: email.trim(),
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
      setCurrentPassword('');
      setPassword('');
      setIsEditing(false);
      setNotice('Profile updated successfully.');
    } catch (updateError) {
      if (updateError.status === 401) {
        navigate('/');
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
      setUser((current) => current ? { ...current, avatar: result.avatar } : current);
      setNotice('Profile photo updated.');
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
      await deleteMyAvatar();
      setUser((current) => current ? { ...current, avatar: '' } : current);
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
    navigate('/');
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

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f5f6f8',
        color: '#1f2937',
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: '32px 24px 60px',
        boxSizing: 'border-box',
      }}
    >

      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        {pageLoading ? (
          <div
            style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '60px 24px',
              textAlign: 'center',
              boxShadow: '0 4px 20px rgb(0 0 0 / 5%)',
              color: '#6b7280',
              fontSize: '15px',
            }}
          >
            Loading your profile…
          </div>
        ) : (
          <>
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
                    {user?.avatar ? (
                      <img
                        src={getImageUrl(user.avatar)}
                        alt={`${user.name}'s profile`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '50%',
                        }}
                      />
                    ) : (
                      getInitials(user?.name)
                    )}
                  </div>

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
                          ID: {user.id}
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
                        ● Active Student
                      </span>
                      {['organizer', 'admin'].includes(user?.role) && (
                        <Link to="/organizer/manage" className="auth-link">
                          Manage clubs and events
                        </Link>
                      )}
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
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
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
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        background: '#fff3ed',
                        color: '#b83b00',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        marginBottom: '14px',
                      }}
                    >
                      👤
                    </div>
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
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: '#111827',
                        marginBottom: '4px',
                      }}
                    >
                      {user?.name || '—'}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      Registered Account Name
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
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        background: '#fff3ed',
                        color: '#b83b00',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        marginBottom: '14px',
                      }}
                    >
                      ✉️
                    </div>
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
                        marginBottom: '4px',
                        wordBreak: 'break-all',
                      }}
                    >
                      {user?.email || '—'}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      Primary Login Email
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
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        background: '#fff3ed',
                        color: '#b83b00',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        marginBottom: '14px',
                      }}
                    >
                      🪪
                    </div>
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
                      Student / User ID
                    </div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: '#111827',
                        marginBottom: '4px',
                      }}
                    >
                      {user?.id || 'Not Assigned'}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      University Identification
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
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        background: '#fff3ed',
                        color: '#b83b00',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        marginBottom: '14px',
                      }}
                    >
                      🛡️
                    </div>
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
                      Account Status
                    </div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: '#047857',
                        marginBottom: '4px',
                      }}
                    >
                      Verified
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      {formatJoinDate(user?.createdAt)}
                    </div>
                  </div>
                </div>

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
                  <div style={{ marginBottom: '18px' }}>
                    <label htmlFor="avatarFile">Profile photo</label>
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