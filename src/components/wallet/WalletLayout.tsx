import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { Wallet, Bell, Settings, Home, QrCode, LogOut } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/lib/auth';
import { useHashRoute } from '@/lib/router';
import { supabase } from '@/lib/supabase';

interface WalletLayoutProps {
  children: ReactNode;
  activeTab: 'home' | 'cards' | 'scan' | 'notifications' | 'settings';
}

const navItems = [
  { id: 'home', label: 'Home', icon: Home, path: '/app/wallet' },
  { id: 'cards', label: 'My cards', icon: Wallet, path: '/app/wallet/cards' },
  { id: 'scan', label: 'Scan', icon: QrCode, path: '/app/wallet/scan' },
  { id: 'notifications', label: 'Alerts', icon: Bell, path: '/app/wallet/notifications' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/app/wallet/settings' },
] as const;

export function WalletLayout({ children, activeTab }: WalletLayoutProps) {
  const { user, profile, signOut } = useAuth();
  const { navigate } = useHashRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    const load = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      if (mounted) setUnread(count || 0);
    };
    load();
    const channel = supabase
      .channel('wallet-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        setUnread((n) => n + 1);
      })
      .subscribe();
    return () => { mounted = false; supabase.removeChannel(channel); };
  }, [user]);

  return (
    <div className="min-h-screen bg-navy-50 flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-navy-50/95 backdrop-blur border-b border-navy-100 text-navy-800">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <Logo size={28} />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-navy-400 hidden sm:block truncate max-w-[140px]">{profile?.full_name || profile?.email}</span>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-9 h-9 rounded-full bg-navy-800 flex items-center justify-center font-bold text-sm text-navy-50 hover:ring-2 hover:ring-navy-800/20 transition-shadow"
              aria-label="Account menu"
            >
              {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-navy-100 px-4 py-3 animate-fade-in bg-navy-50">
            <div className="flex items-center gap-3 pb-3 border-b border-navy-100">
              <div className="w-10 h-10 rounded-full bg-navy-800 flex items-center justify-center font-bold text-navy-50">
                {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold">{profile?.full_name || 'User'}</p>
                <p className="text-xs text-navy-400">{profile?.email}</p>
              </div>
            </div>
            <div className="pt-3 space-y-1">
              <button onClick={() => { navigate('/app/wallet/settings'); setMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-navy-100 text-sm">
                <Settings className="w-4 h-4" /> Preferences
              </button>
              <button onClick={async () => { await signOut(); navigate('/'); }} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-navy-100 text-sm text-red-700">
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 pb-28 max-w-lg mx-auto w-full">
        {children}
      </main>

      {/* Bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-navy-100">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className={`relative flex flex-col items-center gap-0.5 py-2.5 px-3 flex-1 transition-colors ${isActive ? 'text-navy-800' : 'text-navy-300'}`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-navy-800' : ''}`} />
                <span className="text-[10px] font-medium">{item.label}</span>
                {item.id === 'notifications' && unread > 0 && (
                  <span className="absolute -top-1 right-1/2 translate-x-3.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
