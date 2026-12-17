import { Activity } from 'lucide-react';

export default function Logo({ light = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 18 : 20;
  const boxSize = size === 'sm' ? 30 : 36;
  const fontSize = size === 'sm' ? '1.05rem' : '1.2rem';

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          boxShadow: '0 4px 10px rgba(37, 99, 235, 0.35)'
        }}
      >
        <Activity size={iconSize} strokeWidth={2.5} />
      </span>
      <span
        style={{
          fontWeight: 800,
          fontSize,
          letterSpacing: '-0.02em',
          color: light ? '#ffffff' : '#0f172a'
        }}
      >
        Ops<span style={{ color: '#3b82f6' }}>Pulse</span>
      </span>
    </span>
  );
}
