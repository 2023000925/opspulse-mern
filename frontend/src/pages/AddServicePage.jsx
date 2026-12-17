import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, PlusCircle, ShieldCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AddServicePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    url: '',
    description: '',
    monitoringInterval: 60,
    expectedStatus: 200,
    isActive: true
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }

    if (!/^https?:\/\/.+/i.test(form.url.trim())) {
      setError('Please enter a valid public http:// or https:// URL.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/services', {
        name: form.name.trim(),
        url: form.url.trim(),
        description: form.description.trim(),
        monitoringInterval: Number(form.monitoringInterval),
        expectedStatus: Number(form.expectedStatus),
        isActive: form.isActive
      });
      showToast(`Service "${data.service.name}" registered for monitoring.`, 'success');
      navigate(`/services/${data.service._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to register service.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ marginBottom: 16 }}>
        <Link to="/services" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to Services
        </Link>
      </div>

      <div className="card" style={{ padding: 28 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>
          Add Monitored Endpoint
        </h1>
        <p className="page-subtitle" style={{ marginBottom: 22 }}>
          Register a public HTTP or HTTPS endpoint for automated availability and latency checks.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: 10,
            padding: '12px 14px',
            fontSize: '0.84rem',
            color: '#1e40af',
            marginBottom: 20
          }}
        >
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>SSRF Protection Active:</strong> Only public HTTP/HTTPS endpoints are allowed.
            Localhost, private network IPs (10.x, 172.16.x, 192.168.x), and cloud metadata
            addresses are automatically rejected.
          </div>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: '0.86rem',
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="svc-name" className="form-label">
              Service Name *
            </label>
            <input
              id="svc-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="e.g. Production API Gateway"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="svc-url" className="form-label">
              Endpoint URL *
            </label>
            <input
              id="svc-url"
              name="url"
              type="url"
              className="form-input mono"
              placeholder="https://example.com/health"
              value={form.url}
              onChange={handleChange}
              required
            />
            <span className="form-hint">Must be publicly reachable over HTTP or HTTPS.</span>
          </div>

          <div className="form-group">
            <label htmlFor="svc-desc" className="form-label">
              Description
            </label>
            <textarea
              id="svc-desc"
              name="description"
              rows={3}
              className="form-textarea"
              placeholder="Optional description of what this service does..."
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="svc-interval" className="form-label">
                Check Interval (seconds)
              </label>
              <select
                id="svc-interval"
                name="monitoringInterval"
                className="form-select"
                value={form.monitoringInterval}
                onChange={handleChange}
              >
                <option value={30}>Every 30 seconds</option>
                <option value={60}>Every 60 seconds (Default)</option>
                <option value={120}>Every 2 minutes</option>
                <option value={300}>Every 5 minutes</option>
                <option value={900}>Every 15 minutes</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="svc-expected" className="form-label">
                Expected HTTP Status Code
              </label>
              <input
                id="svc-expected"
                name="expectedStatus"
                type="number"
                min={100}
                max={599}
                className="form-input"
                value={form.expectedStatus}
                onChange={handleChange}
              />
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 22, cursor: 'pointer', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
            />
            <span>Enable automated scheduled monitoring immediately</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Link to="/services" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <PlusCircle size={16} />
              <span>{submitting ? 'Validating & Saving...' : 'Register Service'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
