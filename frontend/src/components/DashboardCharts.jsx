import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

const SEVERITY_COLORS = {
  Critical: '#ef4444',
  High: '#f59e0b',
  Medium: '#2563eb',
  Low: '#64748b'
};

function ChartEmpty({ message = 'No monitoring data recorded yet.' }) {
  return (
    <div
      style={{
        height: 240,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#64748b',
        fontSize: '0.88rem',
        background: '#f8fafc',
        borderRadius: 8
      }}
    >
      {message}
    </div>
  );
}

export function UptimeHistoryChart({ data = [] }) {
  if (!data.length) return <ChartEmpty message="No uptime checks recorded yet." />;

  return (
    <div style={{ width: '100%', height: 250 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="uptimeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="uptimePercentage"
            name="Uptime %"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#uptimeFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ResponseTimeChart({ data = [] }) {
  if (!data.length) return <ChartEmpty message="No response time measurements yet." />;

  return (
    <div style={{ width: '100%', height: 250 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis unit="ms" tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="avgResponseTime"
            name="Avg Latency (ms)"
            stroke="#2563eb"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="maxResponseTime"
            name="Max Latency (ms)"
            stroke="#f59e0b"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncidentsBySeverityChart({ data = [] }) {
  const hasAny = data.some((d) => d.count > 0);
  if (!hasAny) return <ChartEmpty message="No incidents recorded yet." />;

  return (
    <div style={{ width: '100%', height: 250 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data.filter((d) => d.count > 0)}
            dataKey="count"
            nameKey="severity"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={88}
            paddingAngle={3}
          >
            {data
              .filter((d) => d.count > 0)
              .map((entry) => (
                <Cell
                  key={entry.severity}
                  fill={SEVERITY_COLORS[entry.severity] || '#64748b'}
                />
              ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncidentTrendsChart({ data = [] }) {
  if (!data.length) return <ChartEmpty message="No incident timeline data available." />;

  return (
    <div style={{ width: '100%', height: 250 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="open" name="Open / Active" fill="#ef4444" radius={[4, 4, 0, 0]} />
          <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ServiceAvailabilityChart({ data = [] }) {
  if (!data.length) return <ChartEmpty message="No monitored services available yet." />;

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 18, left: 20, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fontSize: 11, fill: '#334155' }}
          />
          <Tooltip />
          <Bar dataKey="uptimePercentage" name="Availability %" fill="#2563eb" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
