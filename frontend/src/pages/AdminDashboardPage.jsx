import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Globe,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Play,
  ExternalLink
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { ServiceStatusBadge, SeverityBadge, IncidentStatusBadge } from '../components/StatusBadge';
import {
  UptimeHistoryChart,
  ResponseTimeChart,
  IncidentsBySeverityChart,
  IncidentTrendsChart,
  ServiceAvailabilityChart
} from '../components/DashboardCharts';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { formatDateTime, formatRelativeTime, formatResponseTime } from '../utils/formatters';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkingId, setCheckingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await api.get('/dashboard/admin');
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin dashboard.'));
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

  if (loading) return <LoadingState message="Loading OpsPulse Admin Console..." />;

  if (error) {
    return (
      <div className="card" role="alert">
        <h3 style={{ marginTop: 0, color: '#dc2626' }}>Admin Dashboard Error</h3>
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
          <h1 className="page-title">Administrator Operations Console</h1>
          <p className="page-subtitle">
            Platform-wide service health, incident response metrics, and live MongoDB telemetry.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadDashboard}>
          <RefreshCw size={16} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* 6 Summary Cards */}
      <div className="stats-grid" style={{ marginBottom: 22 }}>
        <StatCard title="Total Users" value={summary.totalUsers} icon={Users} tone="slate" />
        <StatCard title="Monitored Services" value={summary.totalServices} icon={Globe} tone="blue" />
        <StatCard
          title="Operational Services"
          value={summary.operationalServices}
          subtitle={summary.degradedServices > 0 ? `${summary.degradedServices} degraded` : 'Healthy'}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard title="Down Services" value={summary.downServices} icon={AlertOctagon} tone="red" />
        <StatCard title="Open Incidents" value={summary.openIncidents} icon={AlertTriangle} tone="orange" />
        <StatCard
          title="Resolved Incidents"
          value={summary.resolvedIncidents}
          subtitle={summary.avgResponseTime !== null ? `Avg ${summary.avgResponseTime} ms` : undefined}
          icon={ShieldCheck}
          tone="green"
        />
      </div>

      {/* 5 Analytics Charts */}
      <div className="charts-grid" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Uptime History</h2>
              <p className="card-subtitle">Platform availability percentage over time</p>
            </div>
          </div>
          <UptimeHistoryChart data={charts.uptimeHistory} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Response Time Trends</h2>
              <p className="card-subtitle">Average and peak HTTP probe latency (ms)</p>
            </div>
          </div>
          <ResponseTimeChart data={charts.responseTimeTrends} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Incidents by Severity</h2>
              <p className="card-subtitle">Distribution across Critical, High, Medium, and Low</p>
            </div>
          </div>
          <IncidentsBySeverityChart data={charts.incidentsBySeverity} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Incident Trends Over Time</h2>
              <p className="card-subtitle">Daily open vs resolved incident counts</p>
            </div>
          </div>
          <IncidentTrendsChart data={charts.incidentTrends} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Service Availability</h2>
            <p className="card-subtitle">Uptime percentage per monitored service</p>
          </div>
          <Link to="/admin/analytics" className="btn btn-secondary btn-sm">
            Full Analytics
          </Link>
        </div>
        <ServiceAvailabilityChart data={charts.serviceAvailability} />
      </div>

      {/* Service Table */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Monitored Services</h2>
            <p className="card-subtitle">Latest services registered across all users</p>
          </div>
          <Link to="/admin/services" className="btn btn-secondary btn-sm">
            Manage All
          </Link>
        </div>

        {recentServices.length === 0 ? (
          <EmptyState icon={Globe} title="No monitored services" description="No endpoints registered yet." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>URL</th>
                  <th>Current Status</th>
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
                    <td className="mono" style={{ fontSize: '0.8rem', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {svc.url}
                    </td>
                    <td>
                      <ServiceStatusBadge status={svc.currentStatus} />
                    </td>
                    <td className="mono">{formatResponseTime(svc.lastResponseTime)}</td>
                    <td>{formatRelativeTime(svc.lastCheckedAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={checkingId === svc._id}
                          onClick={() => handleRunCheck(svc._id)}
                        >
                          <Play size={13} />
                          <span>{checkingId === svc._id ? 'Checking' : 'Check'}</span>
                        </button>
                        <Link to={`/services/${svc._id}`} className="btn btn-ghost btn-sm">
                          <ExternalLink size={15} />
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

      {/* Incident Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Incidents</h2>
            <p className="card-subtitle">Active and recently resolved incidents</p>
          </div>
          <Link to="/admin/incidents" className="btn btn-secondary btn-sm">
            View All Incidents
          </Link>
        </div>

        {recentIncidents.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No incidents" description="No incidents have been recorded." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Incident ID</th>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Detected Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentIncidents.map((inc) => (
                  <tr key={inc._id}>
                    <td className="mono" style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      #{inc._id.slice(-6).toUpperCase()}
                    </td>
                    <td style={{ fontWeight: 600 }}>{inc.title}</td>
                    <td>{inc.serviceId?.name || 'Deleted Service'}</td>
                    <td>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td>
                      <IncidentStatusBadge status={inc.status} />
                    </td>
                    <td>{formatDateTime(inc.detectedAt)}</td>
                    <td>
                      <Link to={`/incidents/${inc._id}`} className="btn btn-primary btn-sm">
                        Investigate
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
