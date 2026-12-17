import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Save, Trash2, AlertTriangle } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { ServiceStatusBadge, SeverityBadge, IncidentStatusBadge } from '../components/StatusBadge';
import { ResponseTimeChart } from '../components/DashboardCharts';
import LoadingState from '../components/LoadingState';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDateTime, formatResponseTime } from '../utils/formatters';

export default function ServiceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [service, setService] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [activeIncident, setActiveIncident] = useState(null);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [editForm, setEditForm] = useState({
    name: '',
    url: '',
    description: '',
    monitoringInterval: 60,
    expectedStatus: 200,
    isActive: true
  });

  const loadAll = useCallback(async () => {
    try {
      const [svcRes, histRes] = await Promise.all([
        api.get(`/services/${id}`),
        api.get(`/monitoring/${id}/history?page=${page}&limit=10`)
      ]);
      const svc = svcRes.data.service;
      setService(svc);
      setMetrics(svcRes.data.metrics);
      setActiveIncident(svcRes.data.activeIncident);
      setLogs(histRes.data.logs);
      setPagination(histRes.data.pagination);
      setEditForm({
        name: svc.name,
        url: svc.url,
        description: svc.description || '',
        monitoringInterval: svc.monitoringInterval,
        expectedStatus: svc.expectedStatus,
        isActive: svc.isActive
      });
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load service details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, page, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRunCheck = async () => {
    setChecking(true);
    try {
      const { data } = await api.post(`/monitoring/${id}/check`);
      showToast(
        `Check completed: ${data.log.status.toUpperCase()} (${data.log.httpStatusCode || 'ERR'}, ${data.log.responseTime} ms)`,
        data.log.status === 'up' ? 'success' : 'warning'
      );
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Check failed.'), 'error');
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/services/${id}`, {
        name: editForm.name.trim(),
        url: editForm.url.trim(),
        description: editForm.description.trim(),
        monitoringInterval: Number(editForm.monitoringInterval),
        expectedStatus: Number(editForm.expectedStatus),
        isActive: editForm.isActive
      });
      showToast('Service configuration updated.', 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update service.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/services/${id}`);
      showToast('Service deleted.', 'success');
      navigate('/services');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete service.'), 'error');
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState message="Loading service details..." />;
  if (!service) return null;

  const latencyChartData = [...logs]
    .reverse()
    .map((l) => ({
      time: new Date(l.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      avgResponseTime: l.responseTime || 0,
      maxResponseTime: l.responseTime || 0
    }));

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to="/services" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to Services
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 className="page-title">{service.name}</h1>
            <ServiceStatusBadge status={service.currentStatus} />
          </div>
          <p className="page-subtitle mono">{service.url}</p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-primary" onClick={handleRunCheck} disabled={checking}>
            <Play size={16} />
            <span>{checking ? 'Running Check...' : 'Run Check Now'}</span>
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={16} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {activeIncident && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 12,
            padding: '14px 18px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={20} color="#dc2626" />
            <div>
              <div style={{ fontWeight: 700, color: '#991b1b' }}>{activeIncident.title}</div>
              <div style={{ fontSize: '0.84rem', color: '#b91c1c' }}>
                Detected {formatDateTime(activeIncident.detectedAt)} &bull; {activeIncident.failureCount} failures
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SeverityBadge severity={activeIncident.severity} />
            <IncidentStatusBadge status={activeIncident.status} />
            <Link to={`/incidents/${activeIncident._id}`} className="btn btn-secondary btn-sm">
              View Incident
            </Link>
          </div>
        </div>
      )}

      <div className="stats-grid" style={{ marginBottom: 22 }}>
        <StatCard
          title="Uptime"
          value={metrics?.uptimePercentage !== null ? `${metrics.uptimePercentage}%` : '—'}
          subtitle={`${metrics?.upChecks || 0} of ${metrics?.totalChecks || 0} checks passed`}
          tone="green"
        />
        <StatCard
          title="Avg Response Time"
          value={metrics?.avgResponseTime !== null ? `${metrics.avgResponseTime} ms` : '—'}
          subtitle={`Last: ${formatResponseTime(service.lastResponseTime)}`}
          tone="blue"
        />
        <StatCard
          title="Expected HTTP"
          value={service.expectedStatus}
          subtitle={`Last HTTP: ${service.lastStatusCode ?? '—'}`}
          tone="slate"
        />
        <StatCard
          title="Check Interval"
          value={`${service.monitoringInterval}s`}
          subtitle={service.isActive ? 'Scheduler Active' : 'Paused'}
          tone="orange"
        />
      </div>

      <div className="charts-grid" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Latency Trend</h2>
              <p className="card-subtitle">Response time (ms) across recent checks</p>
            </div>
          </div>
          <ResponseTimeChart data={latencyChartData} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Service Configuration</h2>
              <p className="card-subtitle">Update monitoring interval, expected status, or URL</p>
            </div>
          </div>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label htmlFor="edit-name" className="form-label">Name</label>
              <input
                id="edit-name"
                className="form-input"
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="edit-url" className="form-label">URL</label>
              <input
                id="edit-url"
                className="form-input mono"
                value={editForm.url}
                onChange={(e) => setEditForm((p) => ({ ...p, url: e.target.value }))}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label htmlFor="edit-interval" className="form-label">Interval (s)</label>
                <input
                  id="edit-interval"
                  type="number"
                  min={15}
                  max={86400}
                  className="form-input"
                  value={editForm.monitoringInterval}
                  onChange={(e) => setEditForm((p) => ({ ...p, monitoringInterval: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-status" className="form-label">Expected Status</label>
                <input
                  id="edit-status"
                  type="number"
                  min={100}
                  max={599}
                  className="form-input"
                  value={editForm.expectedStatus}
                  onChange={(e) => setEditForm((p) => ({ ...p, expectedStatus: e.target.value }))}
                />
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={editForm.isActive}
                onChange={(e) => setEditForm((p) => ({ ...p, isActive: e.target.checked }))}
              />
              <span>Monitoring active</span>
            </label>
            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Check History</h2>
            <p className="card-subtitle">Paginated HTTP check records stored in MongoDB</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Checked At</th>
                <th>Status</th>
                <th>HTTP Code</th>
                <th>Response Time</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>
                    No checks executed yet. Click &ldquo;Run Check Now&rdquo; to perform a live probe.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td>{formatDateTime(log.checkedAt)}</td>
                    <td>
                      <ServiceStatusBadge status={log.status} />
                      {log.isDemo && (
                        <span className="badge badge-gray" style={{ marginLeft: 6 }}>
                          Demo
                        </span>
                      )}
                    </td>
                    <td className="mono">{log.httpStatusCode ?? '—'}</td>
                    <td className="mono">{formatResponseTime(log.responseTime)}</td>
                    <td style={{ color: log.errorMessage ? '#dc2626' : '#059669', fontSize: '0.84rem' }}>
                      {log.errorMessage || 'Matched expected HTTP status'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Service"
        message={`Delete "${service.name}" and all its historical logs and incidents?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
