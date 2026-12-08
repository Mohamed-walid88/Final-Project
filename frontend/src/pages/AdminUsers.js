import React, { useCallback, useEffect, useState } from 'react';
import { listUsers, updateUser } from '../api';
import { Alert } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import '../styles/ui.css';
import '../styles/student-portal.css';
import '../styles/admin.css';

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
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
    <div className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Manage Users</h1>
            <p className="portal-subtitle">
              Grant or change user roles (Student, Organizer, Admin) and activate or deactivate
              accounts
            </p>
          </div>
        </header>

        <div className="toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or student ID…"
            aria-label="Search users"
            className="input"
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="select"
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
          <div className="table-card">
            <table className="table">
              <thead>
                <tr>
                  <th>Name &amp; ID</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Account Action</th>
                </tr>
              </thead>
              <tbody>
                {users.slice((page - 1) * 10, page * 10).map((u) => {
                  const uid = u._id || u.id;
                  const active = u.isActive !== false;
                  const isBusy = updatingId === uid;
                  return (
                    <tr key={uid}>
                      <td>
                        <div className="table__primary">{u.name}</div>
                        {u.id && <div className="table__secondary">ID: {u.id}</div>}
                      </td>
                      <td style={{ color: '#4b5563' }}>{u.email}</td>
                      <td>
                        <select
                          value={u.role || 'student'}
                          disabled={isBusy}
                          onChange={(e) => handleRoleChange(uid, e.target.value)}
                          aria-label={`Role for ${u.name}`}
                          className="select select--sm"
                        >
                          <option value="student">Student</option>
                          <option value="organizer">Organizer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={active ? 'pill pill--success' : 'pill pill--danger'}>
                          {active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(u)}
                          className={`btn btn--sm ${active ? 'btn--danger' : 'btn--success'}`}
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
        {!loading && !error && users.length > 0 && (
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(users.length / 10))}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}

export default AdminUsers;
