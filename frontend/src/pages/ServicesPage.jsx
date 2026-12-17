import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, PlusCircle, Search, Trash2, Play, ExternalLink } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ServiceStatusBadge } from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatRelativeTime, formatResponseTime } from '../utils/formatters';

export default function ServicesPage({ adminMode = false }) {
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [checkingId, setCheckingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (!adminMode) params.set('scope', 'mine');
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const { data } = await api.get(`/services?${params.toString()}`);
      setServices(data.services);
      setPagination(data.pagination);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch services.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [adminMode, page, search, statusFilter, showToast]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const handleRunCheck = async (serviceId) => {
    setCheckingId(serviceId);
    try {
      const { data } = await api.post(`/monitoring/${serviceId}/check`);
      const statusLabel = data.log?.status === 'up' ? 'Operational' : 'Check Failed';
      showToast(`${data.service.name}: ${statusLabel} (${data.log.responseTime} ms)`, data.log?.status === 'up' ? 'success' : 'warning');
      await loadServices();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to run monitoring check.'), 'error');
    } finally {
      setCheckingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/services/${deleteTarget._id}`);
      showToast(`Deleted "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
      await loadServices();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete service.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{adminMode ? 'All Monitored Services' : 'My Services'}</h1>
          <p className="page-subtitle">
            {adminMode
              ? 'View, probe, and manage all registered services across OpsPulse.'
              : 'Manage your monitored HTTP/HTTPS endpoints and check intervals.'}
          </p>
        </div>
        <Link to="/services/new" className="btn btn-primary">
          <PlusCircle size={16} />
          <span>Add Service</span>
        </Link>
      </div>

      <div className="card">
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
            <Search size={16} style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by service name or URL..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 180 }}
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="operational">Operational</option>
            <option value="degraded">Degraded</option>
            <option value="down">Down</option>
            <option value="unknown">Pending Check</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading services..." />
        ) : services.length === 0 ? (
          <EmptyState
            icon={Globe}
            title="No services found"
            description="No monitored endpoints match your current filters."
            action={
              <Link to="/services/new" className="btn btn-primary">
                <PlusCircle size={16} /> Register Service
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Endpoint URL</th>
                    {adminMode && <th>Owner</th>}
                    <th>Status</th>
                    <th>Interval</th>
                    <th>Response</th>
                    <th>Last Checked</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr key={svc._id}>
                      <td>
                        <Link to={`/services/${svc._id}`} style={{ fontWeight: 600, color: '#2563eb' }}>
                          {svc.name}
                        </Link>
                        {!svc.isActive && (
                          <span className="badge badge-gray" style={{ marginLeft: 8 }}>
                            Paused
                          </span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '0.8rem', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {svc.url}
                      </td>
                      {adminMode && <td>{svc.owner?.name || svc.owner?.email || '—'}</td>}
                      <td>
                        <ServiceStatusBadge status={svc.currentStatus} />
                      </td>
                      <td>{svc.monitoringInterval}s</td>
                      <td className="mono">{formatResponseTime(svc.lastResponseTime)}</td>
                      <td>{formatRelativeTime(svc.lastCheckedAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={checkingId === svc._id}
                            onClick={() => handleRunCheck(svc._id)}
                            title="Run Check Now"
                          >
                            <Play size={13} />
                            <span>{checkingId === svc._id ? 'Checking' : 'Check'}</span>
                          </button>
                          <Link
                            to={`/services/${svc._id}`}
                            className="btn btn-ghost btn-sm"
                            title="View Details"
                          >
                            <ExternalLink size={15} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setDeleteTarget(svc)}
                            aria-label={`Delete ${svc.name}`}
                            style={{ color: '#dc2626' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Monitored Service"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All monitoring logs and incidents for this service will also be removed.`}
        confirmLabel="Delete Service"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
