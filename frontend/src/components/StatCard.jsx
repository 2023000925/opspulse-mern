export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: { bg: '#eff6ff', color: '#2563eb' },
    green: { bg: '#ecfdf5', color: '#059669' },
    red: { bg: '#fef2f2', color: '#dc2626' },
    orange: { bg: '#fffbeb', color: '#d97706' },
    slate: { bg: '#f1f5f9', color: '#334155' }
  };
  const t = tones[tone] || tones.blue;

  return (
    <div className="card" style={{ padding: 18, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>{title}</div>
        <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', marginTop: 4, lineHeight: 1.2 }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: 6 }}>{subtitle}</div>
        )}
      </div>
      {Icon && (
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: t.bg,
            color: t.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
