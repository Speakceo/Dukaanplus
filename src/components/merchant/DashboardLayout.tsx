import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard, Users, Gift, QrCode, BarChart3, Bell, MapPin,
  Settings, CreditCard, LogOut, Menu, X, Store, Sparkles,
  ScanLine, Inbox, Video
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/lib/auth';
import { useHashRoute } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import type { Merchant, Staff } from '@/lib/types';

interface DashboardLayoutProps {
  children: ReactNode;
  activePage: string;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/app/merchant' },
  { id: 'counter', label: 'Counter', icon: ScanLine, path: '/app/merchant/counter' },
  { id: 'customers', label: 'Customers', icon: Users, path: '/app/merchant/customers' },
  { id: 'loyalty', label: 'Loyalty programme', icon: Gift, path: '/app/merchant/loyalty' },
  { id: 'rewards', label: 'Rewards', icon: Gift, path: '/app/merchant/rewards' },
  { id: 'qr', label: 'QR codes', icon: QrCode, path: '/app/merchant/qr' },
  { id: 'transactions', label: 'Transactions', icon: BarChart3, path: '/app/merchant/transactions' },
  { id: 'feedback', label: 'Feedback', icon: Inbox, path: '/app/merchant/feedback' },
  { id: 'campaigns', label: 'Campaigns', icon: Bell, path: '/app/merchant/campaigns' },
  { id: 'reels', label: 'Reels', icon: Video, path: '/app/merchant/reels' },
  { id: 'geofencing', label: 'Geofencing', icon: MapPin, path: '/app/merchant/geofencing' },
  { id: 'ai', label: 'AI assistant', icon: Sparkles, path: '/app/merchant/ai' },
  { id: 'branches', label: 'Branches', icon: Store, path: '/app/merchant/branches' },
  { id: 'billing', label: 'Billing', icon: CreditCard, path: '/app/merchant/billing' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/app/merchant/settings' },
];

export function DashboardLayout({ children, activePage }: DashboardLayoutProps) {
  const { profile, signOut } = useAuth();
  const { navigate } = useHashRoute();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [staffList, setStaffList] = useState<Staff[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('*, merchants(*)')
        .eq('user_id', profile.id)
        .order('invited_at', { ascending: false });
      if (staffData && staffData.length > 0) {
        setStaffList(staffData as unknown as Staff[]);
        setMerchant((staffData[0] as unknown as { merchants: Merchant }).merchants);
      }
    })();
  }, [profile]);

  const go = (path: string) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-navy-50 flex">
      {/* Sidebar — desktop */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-navy-800 text-navy-50 flex flex-col transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <Logo size={30} dark />
          <button className="lg:hidden text-navy-300" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {merchant && (
          <div className="px-4 py-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm" style={{ backgroundColor: merchant.brand_color, color: '#142B46' }}>
                {(merchant.name || 'D')[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{merchant.name}</p>
                <p className="text-xs text-navy-400 capitalize">{merchant.status} · {merchant.plan_id}</p>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => go(item.path)}
                className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive ? 'bg-navy-50 text-navy-800' : 'text-navy-300 hover:bg-white/10 hover:text-navy-50'}`}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-navy-50 flex items-center justify-center font-bold text-sm text-navy-800">
              {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{profile?.full_name || 'User'}</p>
              <p className="text-xs text-navy-400 truncate">{profile?.role}</p>
            </div>
            <button onClick={() => { signOut(); navigate('/'); }} className="text-navy-400 hover:text-white">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-navy-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-navy-100 flex items-center justify-between px-4 h-14">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-navy-50">
            <Menu className="w-5 h-5 text-navy-700" />
          </button>
          <Logo size={26} />
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 lg:p-6 lg:pl-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
