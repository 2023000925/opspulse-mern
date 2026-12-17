import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { formatDateTime } from '../utils/formatters';

const typeStyles = {
  critical: { badge: 'badge-red', label: 'Critical' },
  down: { badge: 'badge-red', label: 'Service Down' },
  recovery: { badge: 'badge-green', label: 'Recovered' },
  resolved: { badge: 'badge-green', label: 'Resolved' },
  info: { badge: 'badge-blue', label: 'Info' }
};

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (unreadOnly) params.set('unreadOnly', 'true');
      const { data } = await api.get(`/notifications?${params.toString()}`);
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setPagination(data.pagination);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch notifications.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      await loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to update notification.'), 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      showToast('All notifications marked as read.', 'success');
      await loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to mark notifications as read.'), 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Alert Notifications</h1>
          <p className="page-subtitle">
            {unreadCount > 0
              ? `You have ${unreadCount} unread alert(s).`
              : 'All alerts have been acknowledged.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setPage(1);
              setUnreadOnly((v) => !v);
            }}
          >
            {unreadOnly ? 'Show All' : 'Unread Only'}
          </button>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-primary" onClick={handleMarkAllRead}>
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingState message="Loading notifications..." />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="Alerts appear here when monitored services go down, recover, or incidents are resolved."
          />
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifications.map((n) => {
                const styleCfg = typeStyles[n.type] || typeStyles.info;
                return (
                  <div
                    key={n._id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 14,
                      padding: 14,
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      background: n.isRead ? '#ffffff' : '#f8fafc'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span className={`badge ${styleCfg.badge}`}>{styleCfg.label}</span>
                        {!n.isRead && <span className="badge badge-blue">Unread</span>}
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{n.title}</div>
                      <div style={{ fontSize: '0.88rem', color: '#475569' }}>{n.message}</div>
                    </div>

                    {!n.isRead && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleMarkRead(n._id)}
                      >
                        <Check size={14} />
                        <span>Mark Read</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
