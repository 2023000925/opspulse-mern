import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, RefreshCw } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { ServiceStatusBadge } from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { formatDateTime, formatResponseTime } from '../utils/formatters';

export default function MonitoringHistoryPage() {
  const { showToast } = useToast();
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (serviceId) params.set('serviceId', serviceId);
      if (status) params.set('status', status);

      const [overviewRes, servicesRes] = await Promise.all([
        api.get(`/monitoring/overview?${params.toString()}`),
        api.get('/services?limit=100')
      ]);

      setSummary(overviewRes.data.summary);
      setLogs(overviewRes.data.logs);
      setPagination(overviewRes.data.pagination);
      setServices(servicesRes.data.services || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch monitoring logs.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, serviceId, status, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monitoring History</h1>
          <p className="page-subtitle">
            Complete HTTP/HTTPS check audit trail recorded in MongoDB.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadData}>
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {summary && (
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <StatCard title="Monitored Services" value={summary.totalServices} tone="blue" />
          <StatCard title="Total Checks Logged" value={summary.totalChecks} tone="slate" />
          <StatCard
            title="Overall Uptime"
            value={summary.uptimePercentage !== null ? `${summary.uptimePercentage}%` : '—'}
            tone="green"
          />
          <StatCard
            title="Average Latency"
            value={summary.avgResponseTime !== null ? `${summary.avgResponseTime} ms` : '—'}
            tone="orange"
          />
        </div>
      )}

      <div className="card">
        <div className="filters-bar">
          <select
            className="form-select"
            style={{ width: 240 }}
            value={serviceId}
            onChange={(e) => {
              setPage(1);
              setServiceId(e.target.value);
            }}
            aria-label="Filter by service"
          >
            <option value="">All Services</option>
            {services.map((svc) => (
              <option key={svc._id} value={svc._id}>
                {svc.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            style={{ width: 170 }}
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            aria-label="Filter by check result"
          >
            <option value="">All Results</option>
            <option value="up">Up (Passed)</option>
            <option value="down">Down (Failed)</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading monitoring logs..." />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No monitoring logs recorded"
            description="Run a manual check or wait for the scheduler to execute checks on your active services."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Checked At</th>
                    <th>Service</th>
                    <th>Result</th>
                    <th>HTTP Code</th>
                    <th>Response Time</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td>{formatDateTime(log.checkedAt)}</td>
                      <td>
                        {log.serviceId ? (
                          <Link
                            to={`/services/${log.serviceId._id}`}
                            style={{ fontWeight: 600, color: '#2563eb' }}
                          >
                            {log.serviceId.name}
                          </Link>
                        ) : (
                          'Deleted Service'
                        )}
                      </td>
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
                        {log.errorMessage || 'OK'}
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
    </div>
  );
}
