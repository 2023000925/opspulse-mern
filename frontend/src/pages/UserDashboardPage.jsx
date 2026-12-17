import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Activity,
  PlusCircle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { ServiceStatusBadge, SeverityBadge, IncidentStatusBadge } from '../components/StatusBadge';
import { UptimeHistoryChart, ResponseTimeChart } from '../components/DashboardCharts';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime, formatResponseTime, formatDuration } from '../utils/formatters';

export default function UserDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkingId, setCheckingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await api.get('/dashboard/user');
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRunCheck = async (serviceId) => {
    setCheckingId(serviceId);
    try {
      await api.post(`/monitoring/${serviceId}/check`);
      showToast('Live endpoint check completed.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Check failed.'), 'error');
    } finally {
      setCheckingId(null);
    }
  };

  if (loading) return <LoadingState message="Loading your monitoring dashboard..." />;

  if (error) {
    return (
      <div className="card" role="alert">
        <h3 style={{ marginTop: 0, color: '#dc2626' }}>Dashboard Error</h3>
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const { summary, charts, recentServices, recentIncidents } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Monitoring Dashboard</h1>
          <p className="page-subtitle">
            Real-time health, latency, and incident telemetry for your registered endpoints.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={loadDashboard}>
            <RefreshCw size={16} />
            <span>Refresh</span>
          </button>
          <Link to="/services/new" className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Add Service</span>
          </Link>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: 22 }}>
        <StatCard title="Monitored Services" value={summary.totalServices} icon={Globe} tone="blue" />
        <StatCard
          title="Operational"
          value={summary.operationalServices}
          subtitle={summary.degradedServices > 0 ? `${summary.degradedServices} degraded` : 'All healthy'}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard title="Down Services" value={summary.downServices} icon={AlertOctagon} tone="red" />
        <StatCard
          title="Open Incidents"
          value={summary.openIncidents}
          subtitle={`${summary.resolvedIncidents} resolved`}
          icon={AlertTriangle}
          tone="orange"
        />
        <StatCard
          title="Avg Response Time"
          value={summary.avgResponseTime !== null ? `${summary.avgResponseTime} ms` : '—'}
          subtitle={summary.uptimePercentage !== null ? `${summary.uptimePercentage}% uptime` : 'No checks yet'}
          icon={Activity}
          tone="slate"
        />
      </div>

      <div className="charts-grid" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Uptime History</h2>
              <p className="card-subtitle">Availability percentage over recorded checks</p>
            </div>
          </div>
          <UptimeHistoryChart data={charts.uptimeHistory} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Response Time Trends</h2>
              <p className="card-subtitle">Average and peak endpoint latency (ms)</p>
            </div>
          </div>
          <ResponseTimeChart data={charts.responseTimeTrends} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">My Monitored Services</h2>
            <p className="card-subtitle">Click a service for detailed history or run an instant check</p>
          </div>
          <Link to="/services" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>

        {recentServices.length === 0 ? (
          <EmptyState
            icon={Globe}
            title="No services registered yet"
            description="Add an HTTP or HTTPS endpoint to start automated availability checks."
            action={
              <Link to="/services/new" className="btn btn-primary">
                <PlusCircle size={16} /> Add Your First Service
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>URL</th>
                  <th>Status</th>
                  <th>Response Time</th>
                  <th>Last Checked</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentServices.map((svc) => (
                  <tr key={svc._id}>
                    <td>
                      <Link to={`/services/${svc._id}`} style={{ fontWeight: 600, color: '#2563eb' }}>
                        {svc.name}
                      </Link>
                    </td>
                    <td className="mono" style={{ fontSize: '0.8rem', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {svc.url}
                    </td>
                    <td>
                      <ServiceStatusBadge status={svc.currentStatus} />
                    </td>
                    <td className="mono">{formatResponseTime(svc.lastResponseTime)}</td>
                    <td>{formatRelativeTime(svc.lastCheckedAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={checkingId === svc._id}
                          onClick={() => handleRunCheck(svc._id)}
                        >
                          {checkingId === svc._id ? 'Checking...' : 'Check Now'}
                        </button>
                        <Link to={`/services/${svc._id}`} className="btn btn-ghost btn-sm">
                          <ExternalLink size={14} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Incidents</h2>
            <p className="card-subtitle">Automated incidents detected on your endpoints</p>
          </div>
          <Link to="/incidents" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>

        {recentIncidents.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No incidents detected"
            description="Your endpoints have not triggered any downtime incidents."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentIncidents.map((inc) => (
                  <tr key={inc._id}>
                    <td style={{ fontWeight: 600 }}>{inc.title}</td>
                    <td>{inc.serviceId?.name || 'Deleted Service'}</td>
                    <td>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td>
                      <IncidentStatusBadge status={inc.status} />
                    </td>
                    <td>{formatDuration(inc.detectedAt, inc.resolvedAt)}</td>
                    <td>
                      <Link to={`/incidents/${inc._id}`} className="btn btn-secondary btn-sm">
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
