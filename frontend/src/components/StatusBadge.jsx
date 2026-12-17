export function ServiceStatusBadge({ status }) {
  const map = {
    operational: { cls: 'badge-green', label: 'Operational', dot: '#10b981' },
    degraded: { cls: 'badge-orange', label: 'Degraded', dot: '#f59e0b' },
    down: { cls: 'badge-red', label: 'Down', dot: '#ef4444' },
    unknown: { cls: 'badge-gray', label: 'Pending Check', dot: '#64748b' },
    up: { cls: 'badge-green', label: 'Up', dot: '#10b981' }
  };
  const cfg = map[status] || map.unknown;
  return (
    <span className={`badge ${cfg.cls}`}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const map = {
    Critical: 'badge-red',
    High: 'badge-orange',
    Medium: 'badge-blue',
    Low: 'badge-gray'
  };
  return <span className={`badge ${map[severity] || 'badge-gray'}`}>{severity || 'Medium'}</span>;
}

export function IncidentStatusBadge({ status }) {
  const map = {
    Open: 'badge-red',
    Investigating: 'badge-orange',
    Resolved: 'badge-green'
  };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status || 'Open'}</span>;
}
