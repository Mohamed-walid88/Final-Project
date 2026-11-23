import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteAccount, getProfile, logout, updateProfile } from '../api';
import { Alert, Button, FormField } from '../components/ui';
import '../components/ui/ui.css';

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // حقول التعديل
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // حالات التحميل والرسائل
  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
      }

      const updatedUser = await updateProfile(updates);
      const mergedUser = { ...user, ...updates, ...(updatedUser || {}) };

      setUser(mergedUser);
      setName(mergedUser.name || '');
      setEmail(mergedUser.email || '');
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
    setPassword('');
    setError('');
    setIsEditing(false);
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

  // استخراج أول حرفين من اسم المستخدم للـ Avatar
  const getInitials = (fullName) => {
    if (!fullName) return 'U';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '500px' }}>
        {pageLoading ? (
          <p className="auth-description" style={{ margin: '20px 0' }}>
            Loading your profile…
          </p>
        ) : (
          <>
            {/* رأس البروفايل (Avatar + الاسم + ID) */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                marginBottom: '26px',
              }}
            >
              <div
                style={{
                  width: '76px',
                  height: '76px',
                  borderRadius: '50%',
                  background: '#b83b00',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '26px',
                  fontWeight: 700,
                  marginBottom: '14px',
                  boxShadow: '0 4px 12px rgb(184 59 0 / 22%)',
                }}
              >
                {getInitials(user?.name)}
              </div>

              <h1 className="auth-title" style={{ marginBottom: '6px' }}>
                {user?.name || 'User Profile'}
              </h1>

              {user?.id && (
                <span
                  style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: '#fff3ed',
                    color: '#b83b00',
                    fontSize: '13px',
                    fontWeight: 600,
                    border: '1px solid rgb(184 59 0 / 20%)',
                  }}
                >
                  ID: {user.id}
                </span>
              )}
            </div>

            <Alert>{error}</Alert>
            <Alert variant="info">{notice}</Alert>

            {!isEditing ? (
              /* وضع العرض (Profile View) */
              <div>
                <div
                  style={{
                    background: '#f5f6f8',
                    borderRadius: '8px',
                    padding: '18px 20px',
                    marginBottom: '24px',
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingBottom: '12px',
                      marginBottom: '12px',
                      borderBottom: '1px solid #e5e7eb',
                    }}
                  >
                    <span style={{ color: '#6b7280', fontSize: '13px', fontWeight: 500 }}>
                      Full Name
                    </span>
                    <span style={{ color: '#111827', fontSize: '14px', fontWeight: 600 }}>
                      {user?.name || '—'}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingBottom: user?.id ? '12px' : 0,
                      marginBottom: user?.id ? '12px' : 0,
                      borderBottom: user?.id ? '1px solid #e5e7eb' : 'none',
                    }}
                  >
                    <span style={{ color: '#6b7280', fontSize: '13px', fontWeight: 500 }}>
                      Email Address
                    </span>
                    <span style={{ color: '#111827', fontSize: '14px', fontWeight: 600 }}>
                      {user?.email || '—'}
                    </span>
                  </div>

                  {user?.id && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ color: '#6b7280', fontSize: '13px', fontWeight: 500 }}>
                        Student / User ID
                      </span>
                      <span style={{ color: '#111827', fontSize: '14px', fontWeight: 600 }}>
                        {user.id}
                      </span>
                    </div>
                  )}
                </div>

                {/* أزرار التحكم */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <Button
                    type="button"
                    onClick={() => {
                      setNotice('');
                      setError('');
                      setIsEditing(true);
                    }}
                    disabled={deleting}
                  >
                    Edit Profile
                  </Button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={deleting}
                    className="button"
                    style={{
                      width: '100%',
                      background: '#fff',
                      color: '#1f2937',
                      border: '1px solid #d1d5db',
                      cursor: 'pointer',
                    }}
                  >
                    Sign Out
                  </button>
                </div>

                <div style={{ textAlign: 'center', marginTop: '20px' }}>
                  <a
                    className="auth-link"
                    href="#delete-account"
                    onClick={(event) => {
                      event.preventDefault();
                      handleDeleteAccount();
                    }}
                    style={{ color: '#dc2626', fontSize: '13px' }}
                  >
                    {deleting ? 'Deleting Account…' : 'Delete Account'}
                  </a>
                </div>
              </div>
            ) : (
              /* وضع التعديل (Edit Mode) */
              <form onSubmit={handleSave}>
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

                <div style={{ display: 'flex', gap: '10px', marginTop: '22px' }}>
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
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Profile;