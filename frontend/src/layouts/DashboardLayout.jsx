import { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe,
  PlusCircle,
  History,
  AlertTriangle,
  Bell,
  UserCircle,
  ShieldAlert,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Logo from '../components/Logo';

export default function DashboardLayout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const { data } = await api.get('/notifications?limit=1');
        if (active) {
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Ignore background badge errors
      }
    }
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`;

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay${sidebarOpen ? ' open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <Link to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setSidebarOpen(false)}>
            <Logo light size="sm" />
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Sidebar">
          {isAdmin && (
            <>
              <div className="sidebar-section-label">Administration</div>
              <NavLink to="/admin" end className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <ShieldAlert size={18} />
                <span>Admin Overview</span>
              </NavLink>
              <NavLink to="/admin/services" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <Globe size={18} />
                <span>All Services</span>
              </NavLink>
              <NavLink to="/admin/incidents" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <AlertTriangle size={18} />
                <span>All Incidents</span>
              </NavLink>
              <NavLink to="/admin/users" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <Users size={18} />
                <span>User Management</span>
              </NavLink>
              <NavLink to="/admin/analytics" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
                <BarChart3 size={18} />
                <span>Monitoring Analytics</span>
              </NavLink>
            </>
          )}

          <div className="sidebar-section-label">Workspace</div>
          <NavLink to="/dashboard" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard size={18} />
            <span>My Dashboard</span>
          </NavLink>
          <NavLink to="/services" end className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <Globe size={18} />
            <span>My Services</span>
          </NavLink>
          <NavLink to="/services/new" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <PlusCircle size={18} />
            <span>Add Service</span>
          </NavLink>
          <NavLink to="/monitoring" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <History size={18} />
            <span>Monitoring History</span>
          </NavLink>
          <NavLink to="/incidents" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <AlertTriangle size={18} />
            <span>My Incidents</span>
          </NavLink>
          <NavLink to="/notifications" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <Bell size={18} />
            <span style={{ flex: 1 }}>Notifications</span>
            {unreadCount > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: 999
                }}
              >
                {unreadCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/profile" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <UserCircle size={18} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user?.name}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>
                {user?.role} account
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#cbd5e1',
                borderRadius: 8,
                padding: 8,
                cursor: 'pointer'
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <span className="topbar-title">
              Smart Cloud Incident Monitoring &amp; Response
            </span>
            <span className="topbar-title-mobile">OpsPulse</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <Link to="/notifications" className="btn btn-ghost btn-sm" aria-label="View notifications">
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="badge badge-red">{unreadCount}</span>
              )}
            </Link>
            <Link to="/services/new" className="btn btn-primary btn-sm">
              <PlusCircle size={16} />
              <span className="hide-mobile">Add Endpoint</span>
            </Link>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
