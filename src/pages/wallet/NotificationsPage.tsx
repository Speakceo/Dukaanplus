import { useState, useEffect } from 'react';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Bell, Gift, TrendingUp, MapPin, Info } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import type { Notification } from '@/lib/types';

const typeIcons = {
  info: Info,
  reward: Gift,
  points: TrendingUp,
  campaign: Bell,
  system: Info,
  geofence: MapPin,
};

const typeColors = {
  info: 'bg-navy-100 text-navy-600',
  reward: 'bg-mint-100 text-mint-600',
  points: 'bg-gold-100 text-gold-600',
  campaign: 'bg-violet-100 text-violet-600',
  system: 'bg-navy-100 text-navy-600',
  geofence: 'bg-mint-100 text-mint-600',
};

export function NotificationsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setNotifications((data as Notification[]) || []);
        setLoading(false);
      });
  }, [user]);

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    setNotifications(notifications.map(n => ({ ...n, is_read: true })));
  };

  return (
    <WalletLayout activeTab="notifications">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-navy-800">Notifications</h1>
          {notifications.some(n => !n.is_read) && (
            <button onClick={markAllRead} className="text-sm text-mint-600 font-semibold">Mark all read</button>
          )}
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-8 h-8" />}
            title="No notifications"
            description="You'll see rewards, points updates and offers here."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => {
              const Icon = typeIcons[n.type] || Info;
              return (
                <button
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className={`w-full text-left card p-4 flex items-start gap-3 transition-all ${!n.is_read ? 'ring-1 ring-mint-200' : 'opacity-70'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${typeColors[n.type]}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-navy-800 truncate">{n.title}</p>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-mint-500 flex-shrink-0" />}
                    </div>
                    {n.body && <p className="text-sm text-navy-400 mt-0.5">{n.body}</p>}
                    <p className="text-xs text-navy-300 mt-1">{new Date(n.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </WalletLayout>
  );
}
