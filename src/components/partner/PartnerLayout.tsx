import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Percent, FileText, LogOut, Menu, X, Handshake, Settings } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/lib/auth';
import { useHashRoute } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/ui/Feedback';
import type { Partner } from '@/lib/types';

interface PartnerLayoutProps {
  children: ReactNode;
  activePage: string;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/app/partner' },
  { id: 'leads', label: 'Leads', icon: Users, path: '/app/partner/leads' },
  { id: 'accounts', label: 'Accounts', icon: Handshake, path: '/app/partner/accounts' },
  { id: 'commissions', label: 'Commissions', icon: Percent, path: '/app/partner/commissions' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/app/partner/settings' },
];

export function PartnerLayout({ children, activePage }: PartnerLayoutProps) {
  const { profile, signOut } = useAuth();
  const { navigate } = useHashRoute();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    supabase.from('partners').select('*').eq('user_id', profile.id).maybeSingle().then(({ data }) => {
      if (!data) {
        // Auto-create partner profile if doesn't exist
        supabase.from('partners').insert({
          user_id: profile.id,
          agency_name: profile.full_name || 'My Agency',
          referral_code: `DUKAAN+-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        }).select().single().then(({ data: newPartner }) => {
          setPartner(newPartner as Partner | null);
          setLoading(false);
        });
      } else {
        setPartner(data as Partner);
        setLoading(false);
      }
    });
  }, [profile]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  const go = (path: string) => { navigate(path); setSidebarOpen(false); };

  return (
    <div className="min-h-screen bg-navy-50 flex">
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-navy-800 text-white flex flex-col transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-navy-700">
          <Logo size={30} dark />
          <button className="lg:hidden text-navy-300" onClick={() => setSidebarOpen(false)}><X className="w-5 h-5" /></button>
        </div>
        {partner && (
          <div className="px-4 py-3 border-b border-navy-700">
            <p className="text-sm font-semibold truncate">{partner.agency_name}</p>
            <p className="text-xs text-navy-400">Code: {partner.referral_code}</p>
          </div>
        )}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button key={item.id} onClick={() => go(item.path)}
                className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-mint-400 text-navy-800' : 'text-navy-300 hover:bg-navy-700'}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-navy-700">
          <button onClick={() => { signOut(); navigate('/'); }} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-navy-300 hover:bg-navy-700">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-navy-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-navy-100 flex items-center justify-between px-4 h-14">
          <button onClick={() => setSidebarOpen(true)} className="p-2"><Menu className="w-5 h-5 text-navy-700" /></button>
          <Logo size={26} />
          <div className="w-9" />
        </header>
        <main className="flex-1 p-4 lg:p-6 lg:pl-8 max-w-6xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
}
