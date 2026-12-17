import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Activity, CheckCircle2, AlertTriangle, BarChart3 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import {
  UptimeHistoryChart,
  ResponseTimeChart,
  IncidentsBySeverityChart,
  IncidentTrendsChart,
  ServiceAvailabilityChart
} from '../components/DashboardCharts';
import LoadingState from '../components/LoadingState';

export default function AdminAnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/admin');
      setData(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load analytics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingState message="Aggregating monitoring analytics..." />;
  if (!data) return null;

  const { summary, charts } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monitoring Analytics</h1>
          <p className="page-subtitle">
            Aggregated uptime, latency, and incident trends calculated from MongoDB telemetry.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadAnalytics}>
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="stats-grid" style={{ marginBottom: 22 }}>
        <StatCard
          title="Platform Uptime"
          value={summary.uptimePercentage !== null ? `${summary.uptimePercentage}%` : '—'}
          subtitle={`${summary.totalChecks} total checks`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Average Latency"
          value={summary.avgResponseTime !== null ? `${summary.avgResponseTime} ms` : '—'}
          icon={Activity}
          tone="blue"
        />
        <StatCard
          title="Active Incidents"
          value={summary.openIncidents}
          icon={AlertTriangle}
          tone="red"
        />
        <StatCard
          title="Tracked Services"
          value={summary.totalServices}
          icon={BarChart3}
          tone="slate"
        />
      </div>

      <div className="charts-grid" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Uptime History</h2>
          </div>
          <UptimeHistoryChart data={charts.uptimeHistory} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Response Time Trends</h2>
          </div>
          <ResponseTimeChart data={charts.responseTimeTrends} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Incidents by Severity</h2>
          </div>
          <IncidentsBySeverityChart data={charts.incidentsBySeverity} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Incident Trends Over Time</h2>
          </div>
          <IncidentTrendsChart data={charts.incidentTrends} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Service Availability Comparison</h2>
        </div>
        <ServiceAvailabilityChart data={charts.serviceAvailability} />
      </div>
    </div>
  );
}
