import type { ReactNode } from 'react';
import { useState } from 'react';
import { LayoutDashboard, Store, Users, CreditCard, Shield, FileText, Bell, Settings, LogOut, Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/lib/auth';
import { useHashRoute } from '@/lib/router';

interface AdminLayoutProps {
  children: ReactNode;
  activePage: string;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/app/admin' },
  { id: 'merchants', label: 'Merchants', icon: Store, path: '/app/admin/merchants' },
  { id: 'users', label: 'Users', icon: Users, path: '/app/admin/users' },
  { id: 'billing', label: 'Billing', icon: CreditCard, path: '/app/admin/billing' },
  { id: 'audit', label: 'Audit logs', icon: FileText, path: '/app/admin/audit' },
  { id: 'tickets', label: 'Support tickets', icon: Bell, path: '/app/admin/tickets' },
  { id: 'config', label: 'System config', icon: Settings, path: '/app/admin/config' },
];

export function AdminLayout({ children, activePage }: AdminLayoutProps) {
  const { profile, signOut } = useAuth();
  const { navigate } = useHashRoute();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const go = (path: string) => { navigate(path); setSidebarOpen(false); };

  return (
    <div className="min-h-screen bg-navy-50 flex">
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-navy-900 text-white flex flex-col transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-navy-700">
          <div className="flex items-center gap-2">
            <Logo size={28} dark />
            <span className="text-xs text-navy-400 font-semibold">Admin</span>
          </div>
          <button className="lg:hidden text-navy-300" onClick={() => setSidebarOpen(false)}><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button key={item.id} onClick={() => go(item.path)}
                className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-mint-400 text-navy-800' : 'text-navy-300 hover:bg-navy-800'}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-navy-700">
          <div className="flex items-center gap-2 px-2 py-2">
            <Shield className="w-4 h-4 text-mint-400" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{profile?.full_name || 'Admin'}</p>
              <p className="text-xs text-navy-400">Super admin</p>
            </div>
            <button onClick={() => { signOut(); navigate('/'); }} className="text-navy-400 hover:text-white"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-navy-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-navy-100 flex items-center justify-between px-4 h-14">
          <button onClick={() => setSidebarOpen(true)} className="p-2"><Menu className="w-5 h-5 text-navy-700" /></button>
          <Logo size={26} />
          <div className="w-9" />
        </header>
        <main className="flex-1 p-4 lg:p-6 lg:pl-8 max-w-7xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
}
