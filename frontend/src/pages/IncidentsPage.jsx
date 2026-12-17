import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SeverityBadge, IncidentStatusBadge } from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { formatDateTime, formatDuration } from '../utils/formatters';

export default function IncidentsPage({ adminMode = false }) {
  const { showToast } = useToast();
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [page, setPage] = useState(1);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (!adminMode) params.set('scope', 'mine');
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (severityFilter) params.set('severity', severityFilter);

      const { data } = await api.get(`/incidents?${params.toString()}`);
      setIncidents(data.incidents);
      setPagination(data.pagination);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch incidents.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [adminMode, page, search, statusFilter, severityFilter, showToast]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{adminMode ? 'All Incidents' : 'My Incidents'}</h1>
          <p className="page-subtitle">
            {adminMode
              ? 'Investigate, assign, and resolve service availability incidents across the platform.'
              : 'Track automated outage incidents and administrator resolution updates.'}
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
              placeholder="Search incidents..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 170 }}
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Investigating">Investigating</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            className="form-select"
            style={{ width: 170 }}
            value={severityFilter}
            onChange={(e) => {
              setPage(1);
              setSeverityFilter(e.target.value);
            }}
            aria-label="Filter by severity"
          >
            <option value="">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading incidents..." />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No incidents found"
            description="No incidents match your current filters."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Service</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Detected</th>
                    <th>Duration</th>
                    <th>Assigned To</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc._id}>
                      <td className="mono" style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        #{inc._id.slice(-6).toUpperCase()}
                      </td>
                      <td style={{ fontWeight: 600, maxWidth: 260 }}>
                        {inc.title}
                        {inc.isDemo && (
                          <span className="badge badge-gray" style={{ marginLeft: 6 }}>
                            Demo
                          </span>
                        )}
                      </td>
                      <td>{inc.serviceId?.name || 'Deleted Service'}</td>
                      <td>
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td>
                        <IncidentStatusBadge status={inc.status} />
                      </td>
                      <td>{formatDateTime(inc.detectedAt)}</td>
                      <td>{formatDuration(inc.detectedAt, inc.resolvedAt)}</td>
                      <td>{inc.assignedTo?.name || 'Unassigned'}</td>
                      <td>
                        <Link to={`/incidents/${inc._id}`} className="btn btn-secondary btn-sm">
                          {adminMode ? 'Manage' : 'View'}
                        </Link>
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
