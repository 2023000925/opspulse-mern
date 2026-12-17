import { Link } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  Bell,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Globe,
  BarChart3,
  Lock
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const dashboardPath = isAdmin ? '/admin' : '/dashboard';

  return (
    <div style={{ background: '#ffffff', minHeight: '100vh', color: '#0f172a' }}>
      {/* 1. Navbar */}
      <header
        style={{
          borderBottom: '1px solid #e2e8f0',
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(8px)',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap'
          }}
        >
          <Link to="/" aria-label="OpsPulse Home">
            <Logo />
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
            <a href="#features" style={{ fontSize: '0.9rem', fontWeight: 500, color: '#475569' }}>
              Features
            </a>
            <a href="#how-it-works" style={{ fontSize: '0.9rem', fontWeight: 500, color: '#475569' }}>
              How It Works
            </a>
            <a href="#capabilities" style={{ fontSize: '0.9rem', fontWeight: 500, color: '#475569' }}>
              Capabilities
            </a>
            <a href="#incidents" style={{ fontSize: '0.9rem', fontWeight: 500, color: '#475569' }}>
              Incidents
            </a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn btn-primary">
                <span>Open Dashboard</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section
        style={{
          background: 'linear-gradient(180deg, #0b1324 0%, #131f38 100%)',
          color: '#ffffff',
          padding: '76px 24px 88px'
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 44,
            alignItems: 'center'
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 999,
                background: 'rgba(37, 99, 235, 0.2)',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                color: '#93c5fd',
                fontSize: '0.8rem',
                fontWeight: 600,
                marginBottom: 20
              }}
            >
              <Activity size={15} />
              Smart Cloud Incident Monitoring &amp; Response Platform
            </span>

            <h1
              style={{
                fontSize: 'clamp(2.1rem, 4vw, 3.2rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                margin: '0 0 18px'
              }}
            >
              Detect endpoint downtime before your users do.
            </h1>

            <p
              style={{
                fontSize: '1.08rem',
                lineHeight: 1.65,
                color: '#cbd5e1',
                margin: '0 0 28px',
                maxWidth: 560
              }}
            >
              OpsPulse continuously probes your HTTP and HTTPS endpoints, measures response latency,
              automatically opens incidents on consecutive failures, and gives engineering teams a
              centralized console to investigate, assign, and resolve outages.
            </p>

            {/* 3. Get Started & Login CTA buttons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to={isAuthenticated ? dashboardPath : '/register'} className="btn btn-primary" style={{ padding: '12px 22px', fontSize: '0.95rem' }}>
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}</span>
                <ArrowRight size={17} />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="btn"
                  style={{
                    padding: '12px 22px',
                    fontSize: '0.95rem',
                    background: 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                    borderColor: 'rgba(255,255,255,0.2)'
                  }}
                >
                  Login to Console
                </Link>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 20,
                marginTop: 28,
                fontSize: '0.84rem',
                color: '#94a3b8'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="#10b981" /> Automated HTTP/HTTPS checks
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="#10b981" /> SSRF-protected probe engine
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="#10b981" /> Role-based incident triage
              </span>
            </div>
          </div>

          {/* 8. Dashboard Preview Card */}
          <div
            id="preview"
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 16,
              padding: 20,
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #1e293b'
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.05em' }}>
                CONSOLE PREVIEW (ILLUSTRATIVE)
              </span>
              <span className="badge badge-green">Live Engine Ready</span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
                marginBottom: 16
              }}
            >
              {[
                { label: 'Operational', val: '12', color: '#10b981' },
                { label: 'Open Incidents', val: '1', color: '#ef4444' },
                { label: 'Avg Latency', val: '184 ms', color: '#3b82f6' }
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: '#131f38',
                    borderRadius: 10,
                    padding: 12,
                    border: '1px solid #1e293b'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.label}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: item.color, marginTop: 4 }}>
                    {item.val}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { name: 'Production Checkout API', url: 'https://api.example.com/health', status: 'Operational', ms: '142 ms', color: '#10b981' },
                { name: 'Customer Portal Web', url: 'https://portal.example.com', status: 'Operational', ms: '218 ms', color: '#10b981' },
                { name: 'Webhook Ingestion Gateway', url: 'https://hooks.example.com/ping', status: 'Down (503)', ms: '310 ms', color: '#ef4444' }
              ].map((row) => (
                <div
                  key={row.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    background: '#131f38',
                    borderRadius: 10,
                    padding: '10px 12px',
                    border: '1px solid #1e293b'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#f8fafc' }}>{row.name}</div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{row.url}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: row.color }}>{row.status}</div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{row.ms}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Feature Overview */}
      <section id="features" style={{ padding: '72px 24px', background: '#f8fafc' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 44px' }}>
            <h2 style={{ fontSize: '1.9rem', fontWeight: 800, margin: '0 0 10px' }}>
              Built for Reliable Application Availability
            </h2>
            <p style={{ color: '#475569', margin: 0 }}>
              Every component of OpsPulse connects directly to real MongoDB telemetry and automated HTTP/HTTPS checks.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 20
            }}
          >
            {[
              {
                icon: Globe,
                title: 'HTTP/HTTPS Endpoint Probing',
                desc: 'Verify expected HTTP status codes, measure response times in milliseconds, and detect timeouts or connection failures.'
              },
              {
                icon: AlertTriangle,
                title: 'Smart Incident Detection',
                desc: 'Automatically open incidents after consecutive failed checks while preventing duplicate alerts for ongoing outages.'
              },
              {
                icon: Bell,
                title: 'In-App Alert Notifications',
                desc: 'Receive instant notifications when services go down, critical incidents open, services recover, or admins resolve issues.'
              },
              {
                icon: Lock,
                title: 'SSRF-Hardened Security',
                desc: 'Validates URLs, blocks private/loopback/metadata IP ranges, checks resolved DNS records, and enforces strict ownership.'
              }
            ].map((f) => (
              <div key={f.title} className="card" style={{ padding: 24 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14
                  }}
                >
                  <f.icon size={22} />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 700 }}>{f.title}</h3>
                <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" style={{ padding: '72px 24px', background: '#ffffff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 44px' }}>
            <h2 style={{ fontSize: '1.9rem', fontWeight: 800, margin: '0 0 10px' }}>How OpsPulse Works</h2>
            <p style={{ color: '#475569', margin: 0 }}>
              From endpoint registration to automated recovery tracking in four clear steps.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 20
            }}
          >
            {[
              { step: '01', title: 'Register Endpoints', desc: 'Add your public HTTP/HTTPS URL, expected status code (e.g., 200), and check interval.' },
              { step: '02', title: 'Automated Checks', desc: 'The Node.js scheduler runs non-overlapping probes and logs status codes and latency in MongoDB.' },
              { step: '03', title: 'Incident Generation', desc: 'Consecutive failures trigger a single tracked incident with severity classification and owner alerts.' },
              { step: '04', title: 'Triage & Resolution', desc: 'Admins investigate, assign ownership, and resolve incidents—or OpsPulse auto-resolves on recovery.' }
            ].map((s) => (
              <div key={s.step} className="card" style={{ padding: 22, background: '#f8fafc' }}>
                <div className="mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#2563eb', marginBottom: 8 }}>
                  STEP {s.step}
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 700 }}>{s.title}</h3>
                <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Monitoring Capabilities & 7. Incident Management */}
      <section id="capabilities" style={{ padding: '72px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 24
          }}
        >
          <div className="card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Clock size={22} color="#2563eb" />
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Monitoring Capabilities</h3>
            </div>
            <p style={{ color: '#475569', fontSize: '0.92rem', marginBottom: 16 }}>
              Focused, transparent application endpoint monitoring built on Node.js HTTP/HTTPS probes:
            </p>
            <ul style={{ margin: 0, paddingLeft: 20, color: '#334155', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
              <li>Configurable check intervals (from 15s up to 24h, default 60s)</li>
              <li>Real-time response latency measurement in milliseconds</li>
              <li>Expected HTTP status code validation (200, 201, 204, etc.)</li>
              <li>Request timeout detection and unreachable host reporting</li>
              <li>Per-service overlap locks to prevent concurrent check collisions</li>
              <li>Full paginated check logs stored in MongoDB</li>
            </ul>
          </div>

          <div id="incidents" className="card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <ShieldCheck size={22} color="#059669" />
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Incident Management Lifecycle</h3>
            </div>
            <p style={{ color: '#475569', fontSize: '0.92rem', marginBottom: 16 }}>
              Structured response workflows that keep both service owners and administrators aligned:
            </p>
            <ul style={{ margin: 0, paddingLeft: 20, color: '#334155', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
              <li>Failure threshold protection against single transient blips</li>
              <li>Duplicate-free active incident updates on ongoing downtime</li>
              <li>Severity classification: Critical, High, Medium, and Low</li>
              <li>Workflow states: Open → Investigating → Resolved</li>
              <li>Administrator assignment, investigation notes, and duration tracking</li>
              <li>Automatic recovery detection and new incident creation on re-failure</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 9. Footer */}
      <footer style={{ background: '#0b1324', color: '#94a3b8', padding: '36px 24px' }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <Logo light size="sm" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
            <BarChart3 size={16} color="#3b82f6" />
            <span>OpsPulse — MERN Stack Application Monitoring &amp; Incident Response Platform</span>
          </div>
          <div style={{ fontSize: '0.82rem' }}>
            &copy; {new Date().getFullYear()} OpsPulse. Built with MongoDB, Express, React &amp; Node.js.
          </div>
        </div>
      </footer>
    </div>
  );
}
