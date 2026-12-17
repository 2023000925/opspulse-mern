import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../App';
import api from '../services/api';

vi.mock('../services/api', () => {
  return {
    default: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn()
    },
    extractErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback
  };
});

function renderAt(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('OpsPulse Frontend Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders the public landing page with hero, capabilities, and auth CTAs', () => {
    renderAt('/');
    expect(screen.getByText(/Detect endpoint downtime before your users do/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started Free/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Login to Console/i })).toBeInTheDocument();
    expect(screen.getByText(/Monitoring Capabilities/i)).toBeInTheDocument();
    expect(screen.getByText(/Incident Management Lifecycle/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected /dashboard to /login', async () => {
    renderAt('/dashboard');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Sign in to OpsPulse/i })).toBeInTheDocument();
    });
  });

  it('validates login form and logs in a standard user', async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValueOnce({
      data: {
        token: 'fake-jwt',
        user: { _id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' }
      }
    });
    api.get.mockImplementation((url) => {
      if (url.startsWith('/notifications')) {
        return Promise.resolve({ data: { notifications: [], unreadCount: 0 } });
      }
      if (url === '/dashboard/user') {
        return Promise.resolve({
          data: {
            summary: {
              totalServices: 1,
              operationalServices: 1,
              degradedServices: 0,
              downServices: 0,
              openIncidents: 0,
              resolvedIncidents: 0,
              avgResponseTime: 142,
              uptimePercentage: 100
            },
            charts: { uptimeHistory: [], responseTimeTrends: [] },
            recentServices: [
              {
                _id: 's1',
                name: 'Example API',
                url: 'https://example.com',
                currentStatus: 'operational',
                lastResponseTime: 142,
                lastCheckedAt: new Date().toISOString()
              }
            ],
            recentIncidents: []
          }
        });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/login');

    // Empty submit shows validation message
    await user.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/email address and password/i);

    await user.type(screen.getByLabelText(/Email Address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /My Monitoring Dashboard/i })).toBeInTheDocument();
    });
    expect(screen.getByText('Example API')).toBeInTheDocument();
  });

  it('validates registration form password mismatch', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText(/Full Name/i), 'Test Student');
    await user.type(screen.getByLabelText(/Email Address/i), 'student@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Passwords do not match/i);
  });

  it('renders Admin Dashboard for authenticated admin user', async () => {
    localStorage.setItem('opspulse_token', 'admin-jwt');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { user: { _id: 'a1', name: 'Ops Admin', email: 'admin@opspulse.local', role: 'admin' } }
        });
      }
      if (url.startsWith('/notifications')) {
        return Promise.resolve({ data: { notifications: [], unreadCount: 2 } });
      }
      if (url === '/dashboard/admin') {
        return Promise.resolve({
          data: {
            summary: {
              totalUsers: 4,
              totalServices: 6,
              operationalServices: 5,
              degradedServices: 0,
              downServices: 1,
              openIncidents: 1,
              resolvedIncidents: 3,
              avgResponseTime: 210,
              uptimePercentage: 98.5
            },
            charts: {
              uptimeHistory: [],
              responseTimeTrends: [],
              incidentsBySeverity: [],
              incidentTrends: [],
              serviceAvailability: []
            },
            recentServices: [],
            recentIncidents: []
          }
        });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/admin');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Administrator Operations Console/i })).toBeInTheDocument();
    });
    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('Open Incidents')).toBeInTheDocument();
  });
});
