import { useState } from 'react';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useDealership } from '../context/DealershipContext';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationDrawer({ open, onClose }: NotificationDrawerProps) {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useDealership();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  if (!open) return null;

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const formatTime = (ts: unknown) => {
    const sec = (ts as { seconds?: number })?.seconds;
    if (!sec) return 'Just now';
    return new Date(sec * 1000).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C1508]/60">
      <motion.div
        initial={{ x: 64, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md bg-[#FFFEF9] h-full border-l border-[#C99A2E]/45 flex flex-col shadow-2xl"
      >
        <div className="px-6 py-5 border-b border-[#EEDFA9] bg-[#FBF6E8] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#855D06]" />
            <h2 className="font-display text-lg font-bold text-[#1C1508]">Notifications</h2>
            {unreadCount > 0 && (
              <span className="text-xs font-mono text-[#855D06] font-semibold">
                · {unreadCount} unread
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#4E3D1E] hover:bg-[#F3E6C3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#EEDFA9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F4E9CC] rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === 'all' ? 'bg-[#FFFEF9] text-[#1C1508] shadow-sm' : 'text-[#5A4622]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === 'unread' ? 'bg-[#FFFEF9] text-[#1C1508] shadow-sm' : 'text-[#5A4622]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#855D06] hover:text-[#1C1508] cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#EEDFA9]">
          {visible.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Bell className="w-8 h-8 text-[#C99A2E] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#1C1508]">No notifications here</p>
              <p className="text-xs text-[#5A4622] mt-1">
                Real-time alerts for inquiries, vehicle updates, and role changes appear here.
              </p>
            </div>
          ) : (
            visible.map((item) => (
              <div
                key={item.id}
                className={`px-6 py-4 transition-colors ${
                  item.read ? 'bg-[#FFFEF9]' : 'bg-[#F8ECD0]/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#6E5629] mb-1">
                      <span className="capitalize font-semibold text-[#855D06]">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTime(item.createdAt)}</span>
                      {!item.read && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1C1508] font-semibold">New</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[#1C1508]">{item.title}</h3>
                    <p className="text-sm text-[#4E3D1E] mt-1 leading-relaxed">{item.message}</p>
                  </div>

                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(item.id)}
                      title="Mark as read"
                      className="shrink-0 w-8 h-8 rounded-lg border border-[#C99A2E]/40 inline-flex items-center justify-center text-[#5A4622] hover:bg-[#FBF6E8] hover:text-[#1C1508] cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
