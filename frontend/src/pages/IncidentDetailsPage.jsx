import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Clock, AlertTriangle } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SeverityBadge, IncidentStatusBadge, ServiceStatusBadge } from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import { formatDateTime, formatDuration } from '../utils/formatters';

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [incident, setIncident] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Open');
  const [severity, setSeverity] = useState('High');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadIncident = useCallback(async () => {
    try {
      const res = await api.get(`/incidents/${id}`);
      const inc = res.data.incident;
      setIncident(inc);
      setStatus(inc.status);
      setSeverity(inc.severity);
      setAssignedTo(inc.assignedTo?._id || '');

      if (isAdmin) {
        const usersRes = await api.get('/users?role=admin&limit=50');
        setAdmins(usersRes.data.users || []);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load incident details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, showToast]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/incidents/${id}/assign`, { assignedTo: assignedTo || null });
      showToast('Incident assignment updated.', 'success');
      await loadIncident();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to assign incident.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/incidents/${id}/status`, {
        status,
        severity,
        resolutionNote: resolutionNote.trim() || undefined
      });
      setResolutionNote('');
      showToast(`Incident updated (${status}).`, 'success');
      await loadIncident();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update incident status.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading incident details..." />;
  if (!incident) return null;

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to={isAdmin ? '/admin/incidents' : '/incidents'} className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to Incidents
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono badge badge-gray">#{incident._id.slice(-6).toUpperCase()}</span>
            <SeverityBadge severity={incident.severity} />
            <IncidentStatusBadge status={incident.status} />
          </div>
          <h1 className="page-title" style={{ marginTop: 8 }}>
            {incident.title}
          </h1>
          <p className="page-subtitle">
            Detected {formatDateTime(incident.detectedAt)} &bull; Duration:{' '}
            <strong>{formatDuration(incident.detectedAt, incident.resolvedAt)}</strong>
          </p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>
            Incident Summary &amp; Diagnostics
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 18 }}>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Affected Service</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {incident.serviceId ? (
                  <Link to={`/services/${incident.serviceId._id}`} style={{ color: '#2563eb' }}>
                    {incident.serviceId.name}
                  </Link>
                ) : (
                  'Deleted Service'
                )}
              </div>
              {incident.serviceId?.currentStatus && (
                <div style={{ marginTop: 6 }}>
                  <ServiceStatusBadge status={incident.serviceId.currentStatus} />
                </div>
              )}
            </div>

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Service Owner</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{incident.ownerId?.name || '—'}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{incident.ownerId?.email}</div>
            </div>

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Failure Count</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem', marginTop: 4 }}>
                {incident.failureCount}
              </div>
            </div>

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Assigned Admin</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>
                {incident.assignedTo?.name || 'Unassigned'}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: 6 }}>
              Error Details
            </div>
            <div
              className="mono"
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                padding: 12,
                borderRadius: 8,
                fontSize: '0.84rem'
              }}
            >
              {incident.errorDetails || 'No error details recorded.'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: 6 }}>
              Timeline &amp; Notes
            </div>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                padding: 12,
                borderRadius: 8,
                fontSize: '0.88rem',
                color: '#334155'
              }}
            >
              {incident.description || 'No description provided.'}
            </pre>
          </div>

          <div style={{ display: 'flex', gap: 20, marginTop: 16, fontSize: '0.84rem', color: '#64748b' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={15} /> Detected: {formatDateTime(incident.detectedAt)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} /> Resolved: {incident.resolvedAt ? formatDateTime(incident.resolvedAt) : 'Ongoing'}
            </span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <ShieldCheck size={20} color="#2563eb" />
            <h2 className="card-title">
              {isAdmin ? 'Administrator Response Controls' : 'Resolution Status'}
            </h2>
          </div>

          {!isAdmin ? (
            <div style={{ background: '#f8fafc', padding: 16, borderRadius: 10, color: '#475569', fontSize: '0.9rem' }}>
              <p style={{ marginTop: 0 }}>
                Your incident is currently <strong>{incident.status}</strong>.
              </p>
              <p style={{ marginBottom: 0 }}>
                Administrators can investigate, assign responders, and mark incidents resolved, or OpsPulse
                will automatically resolve this incident once your endpoint returns HTTP{' '}
                {incident.serviceId?.expectedStatus || 200}.
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={handleAssign} style={{ marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid #e2e8f0' }}>
                <div className="form-group">
                  <label htmlFor="inc-assign" className="form-label">
                    Assign Administrator
                  </label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <select
                      id="inc-assign"
                      className="form-select"
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {admins.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name} ({a.email})
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-secondary" disabled={saving}>
                      Assign
                    </button>
                  </div>
                </div>
              </form>

              <form onSubmit={handleStatusUpdate}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label htmlFor="inc-status" className="form-label">
                      Incident Status
                    </label>
                    <select
                      id="inc-status"
                      className="form-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="Open">Open</option>
                      <option value="Investigating">Investigating</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="inc-severity" className="form-label">
                      Severity
                    </label>
                    <select
                      id="inc-severity"
                      className="form-select"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="inc-note" className="form-label">
                    Investigation / Resolution Note
                  </label>
                  <textarea
                    id="inc-note"
                    rows={3}
                    className="form-textarea"
                    placeholder="Document root cause, mitigation steps, or resolution details..."
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Update Incident'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
