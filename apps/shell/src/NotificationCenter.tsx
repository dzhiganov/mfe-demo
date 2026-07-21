import { useEffect, useState } from 'react';
import { on } from '@advancedfrontend/contracts';

type Notification = { id: string; message: string };

function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    return on('user:deactivated', ({ userName, by }) => {
      setNotifications((prev) => [
        { id: `${Date.now()}`, message: `User ${userName} was deactivated by ${by}` },
        ...prev,
      ]);
    });
  }, []);

  return notifications;
}

export function NotificationCenter() {
  const notifications = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="notification-center">
      <button className="notification-bell" onClick={() => setOpen((v) => !v)}>
        🔔
        {notifications.length > 0 && (
          <span className="notification-badge">{notifications.length}</span>
        )}
      </button>
      {open && (
        <div className="notification-list">
          {notifications.length === 0 ? (
            <p className="notification-empty">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <p key={n.id} className="notification-item">
                {n.message}
              </p>
            ))
          )}
        </div>
      )}
    </div>
  );
}
