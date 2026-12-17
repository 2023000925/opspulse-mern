import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDateTime } from '../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [roleTarget, setRoleTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);

      const { data } = await api.get(`/users?${params.toString()}`);
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch users.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleConfirmRoleChange = async () => {
    if (!roleTarget) return;
    setUpdating(true);
    try {
      const nextRole = roleTarget.role === 'admin' ? 'user' : 'admin';
      await api.put(`/users/${roleTarget._id}/role`, { role: nextRole });
      showToast(`${roleTarget.name} is now "${nextRole}".`, 'success');
      setRoleTarget(null);
      await loadUsers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update user role.'), 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">
            View registered users, service counts, and manage administrator privileges.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
            <Search size={16} style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 160 }}
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            aria-label="Filter by role"
          >
            <option value="">All Roles</option>
            <option value="admin">Admins</option>
            <option value="user">Users</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading users..." />
        ) : users.length === 0 ? (
          <EmptyState icon={Users} title="No users found" description="No accounts match your filter." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Services</th>
                    <th>Incidents</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id}>
                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                        <td className="mono" style={{ fontSize: '0.84rem' }}>{u.email}</td>
                        <td>
                          <span className={`badge ${u.role === 'admin' ? 'badge-blue' : 'badge-gray'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td>{u.serviceCount ?? 0}</td>
                        <td>{u.incidentCount ?? 0}</td>
                        <td>{formatDateTime(u.createdAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf}
                            onClick={() => setRoleTarget(u)}
                          >
                            {isSelf
                              ? 'Current Admin'
                              : u.role === 'admin'
                              ? 'Demote to User'
                              : 'Promote to Admin'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(roleTarget)}
        title="Change User Role"
        variant="primary"
        message={
          roleTarget
            ? `Change ${roleTarget.name}'s role from "${roleTarget.role}" to "${
                roleTarget.role === 'admin' ? 'user' : 'admin'
              }"?`
            : ''
        }
        confirmLabel="Update Role"
        loading={updating}
        onConfirm={handleConfirmRoleChange}
        onCancel={() => setRoleTarget(null)}
      />
    </div>
  );
}
