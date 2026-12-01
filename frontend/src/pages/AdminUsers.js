import React, { useCallback, useEffect, useState } from 'react';
import { listUsers, updateUser } from '../api';
import { Alert } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filters = {};
      if (search.trim()) filters.search = search.trim();
      if (roleFilter) filters.role = roleFilter;

      const data = await listUsers(filters);
      const userList = Array.isArray(data) ? data : data?.users || [];
      setUsers(userList);
    } catch (err) {
      setError(err.message || 'Unable to load users list.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setError('');
    setNotice('');
    setUpdatingId(userId);
    try {
      await updateUser(userId, { role: newRole });
      setUsers((prev) =>
        prev.map((u) => ((u._id || u.id) === userId ? { ...u, role: newRole } : u))
      );
      setNotice(`User role updated to "${newRole}".`);
    } catch (err) {
      setError(err.message || 'Failed to update user role.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async (user) => {
    const userId = user._id || user.id;
    const nextStatus = user.isActive === false ? true : false;
    setError('');
    setNotice('');
    setUpdatingId(userId);
    try {
      await updateUser(userId, { isActive: nextStatus });
      setUsers((prev) =>
        prev.map((u) => ((u._id || u.id) === userId ? { ...u, isActive: nextStatus } : u))
      );
      setNotice(`Account ${nextStatus ? 'activated' : 'deactivated'} successfully.`);
    } catch (err) {
      setError(err.message || 'Failed to update account status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '36px 24px 60px' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ margin: '0 0 6px', fontSize: '26px', color: '#111827' }}>Manage Users</h1>
        <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
          Grant or change user roles (Student, Organizer, Admin) and activate or deactivate accounts
        </p>
      </div>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
          background: '#fff',
          padding: '14px 16px',
          borderRadius: '10px',
          border: '1px solid #e5e7eb',
        }}
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, or student ID…"
          style={{
            flex: '1 1 240px',
            padding: '9px 12px',
            borderRadius: '6px',
            border: '1px solid #d1d5db',
            fontSize: '14px',
          }}
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{
            padding: '9px 12px',
            borderRadius: '6px',
            border: '1px solid #d1d5db',
            fontSize: '14px',
            background: '#fff',
          }}
        >
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="organizer">Organizer</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <Alert>{error}</Alert>
      <Alert variant="info">{notice}</Alert>

      {loading ? (
        <Loading message="Loading users…" />
      ) : error && users.length === 0 ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="Try clearing your search or role filter to see all registered users."
        />
      ) : (
        <div
          style={{
            background: '#fff',
            borderRadius: '10px',
            border: '1px solid #e5e7eb',
            overflowX: 'auto',
            boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px', color: '#374151' }}>Name &amp; ID</th>
                <th style={{ padding: '12px 16px', color: '#374151' }}>Email</th>
                <th style={{ padding: '12px 16px', color: '#374151' }}>Role</th>
                <th style={{ padding: '12px 16px', color: '#374151' }}>Status</th>
                <th style={{ padding: '12px 16px', color: '#374151' }}>Account Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const uid = u._id || u.id;
                const active = u.isActive !== false;
                const isBusy = updatingId === uid;
                return (
                  <tr key={uid} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#111827' }}>{u.name}</div>
                      {u.id && (
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>ID: {u.id}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#4b5563' }}>{u.email}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <select
                        value={u.role || 'student'}
                        disabled={isBusy}
                        onChange={(e) => handleRoleChange(uid, e.target.value)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                          background: '#fff',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        <option value="student">Student</option>
                        <option value="organizer">Organizer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 600,
                          background: active ? '#ecfdf5' : '#fef2f2',
                          color: active ? '#047857' : '#dc2626',
                        }}
                      >
                        {active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(u)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: active ? '1px solid #fecaca' : '1px solid #a7f3d0',
                          background: active ? '#fef2f2' : '#ecfdf5',
                          color: active ? '#dc2626' : '#047857',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {isBusy ? 'Updating…' : active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;