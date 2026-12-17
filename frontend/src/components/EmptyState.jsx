export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '44px 20px',
        border: '1px dashed #cbd5e1',
        borderRadius: 12,
        background: '#f8fafc'
      }}
    >
      {Icon && (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: '#e2e8f0',
            color: '#475569',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{title}</h3>
      {description && (
        <p style={{ margin: '0 auto 16px', maxWidth: 420, fontSize: '0.88rem', color: '#64748b' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
