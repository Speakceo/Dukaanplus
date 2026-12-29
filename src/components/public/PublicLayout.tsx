import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { Menu, X, Wallet, Store, Handshake, Shield, ArrowRight } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useHashRoute } from '@/lib/router';

interface PublicLayoutProps {
  children: ReactNode;
}

const navLinks = [
  { label: 'How it works', path: '/how-it-works' },
  { label: 'For businesses', path: '/businesses' },
  { label: 'For customers', path: '/customers' },
  { label: 'Industries', path: '/industries' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Contact', path: '/contact' },
];

export function PublicLayout({ children }: PublicLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { navigate, route } = useHashRoute();
  const currentPath = route.split('?')[0];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (path: string) => {
    navigate(path);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-navy-50">
      <header className="fixed top-0 left-0 right-0 z-40">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 pt-3">
          <div
            className={`flex items-center justify-between h-[3.75rem] px-3 sm:px-4 rounded-full paper-nav transition-all duration-300 ${scrolled ? 'paper-nav-scrolled' : ''}`}
          >
            <button onClick={() => go('/')} className="flex items-center pl-1.5" aria-label="DUKAAN+ home">
              <Logo size={30} />
            </button>

            <nav className="hidden lg:flex items-center gap-0.5">
              {navLinks.map((link) => {
                const isActive = currentPath === link.path;
                return (
                  <button
                    key={link.path}
                    onClick={() => go(link.path)}
                    className={`px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${isActive ? 'text-navy-800 bg-navy-100' : 'text-navy-500 hover:text-navy-800'}`}
                  >
                    {link.label}
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center gap-2 pr-1">
              <button
                onClick={() => go('/signin')}
                className="btn-secondary btn-sm"
              >
                Sign in
              </button>
              <button onClick={() => go('/signup')} className="btn-primary btn-sm">
                Start free trial <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              className="lg:hidden p-2 rounded-full text-navy-800"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden mx-4 mt-2 rounded-3xl paper-nav paper-nav-scrolled animate-fade-in">
            <div className="px-4 py-4 space-y-1">
              {navLinks.map((link) => (
                <button
                  key={link.path}
                  onClick={() => go(link.path)}
                  className="block w-full text-left px-4 py-3 rounded-2xl text-sm font-medium text-navy-700 hover:bg-navy-100"
                >
                  {link.label}
                </button>
              ))}
              <div className="pt-2 border-t border-navy-100 flex flex-col gap-2">
                <button onClick={() => go('/qr-demo')} className="btn-secondary w-full">Live QR demo</button>
                <button onClick={() => go('/signin')} className="btn-secondary w-full">Sign in</button>
                <button onClick={() => go('/signup')} className="btn-primary w-full">Start free trial</button>
              </div>
              <div className="pt-2 border-t border-navy-100 flex flex-col gap-1">
                <button onClick={() => go('/app/wallet')} className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-500 hover:bg-navy-100 rounded-2xl">
                  <Wallet className="w-4 h-4" /> Customer wallet
                </button>
                <button onClick={() => go('/app/merchant')} className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-500 hover:bg-navy-100 rounded-2xl">
                  <Store className="w-4 h-4" /> Merchant dashboard
                </button>
                <button onClick={() => go('/app/partner')} className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-500 hover:bg-navy-100 rounded-2xl">
                  <Handshake className="w-4 h-4" /> Partner portal
                </button>
                <button onClick={() => go('/app/admin')} className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-500 hover:bg-navy-100 rounded-2xl">
                  <Shield className="w-4 h-4" /> Super admin
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="pt-[4.75rem]">{children}</main>

      <footer className="bg-navy-800 text-navy-200">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
            <div className="col-span-2 md:col-span-1">
              <Logo size={32} dark />
              <p className="mt-4 text-sm text-navy-300 max-w-xs leading-relaxed">One wallet for every dukaan — loyalty, rewards and memberships on a single scan.</p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-navy-50 mb-3">Product</h2>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => go('/how-it-works')} className="hover:text-navy-50 transition-colors">How it works</button></li>
                <li><button onClick={() => go('/businesses')} className="hover:text-navy-50 transition-colors">For businesses</button></li>
                <li><button onClick={() => go('/customers')} className="hover:text-navy-50 transition-colors">For customers</button></li>
                <li><button onClick={() => go('/pricing')} className="hover:text-navy-50 transition-colors">Pricing</button></li>
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-navy-50 mb-3">Company</h2>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => go('/partners')} className="hover:text-navy-50 transition-colors">Partners</button></li>
                <li><button onClick={() => go('/contact')} className="hover:text-navy-50 transition-colors">Contact</button></li>
                <li><button onClick={() => go('/help')} className="hover:text-navy-50 transition-colors">Help centre</button></li>
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-navy-50 mb-3">Legal</h2>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => go('/privacy')} className="hover:text-navy-50 transition-colors">Privacy policy</button></li>
                <li><button onClick={() => go('/terms')} className="hover:text-navy-50 transition-colors">Terms of service</button></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-navy-700 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-navy-400">© 2026 DUKAAN+ Technologies Pvt. Ltd. Made in India.</p>
            <div className="flex items-center gap-4 text-xs text-navy-400">
              <button onClick={() => go('/app/wallet')} className="hover:text-navy-50">Customer wallet</button>
              <button onClick={() => go('/app/merchant')} className="hover:text-navy-50">Merchant</button>
              <button onClick={() => go('/app/admin')} className="hover:text-navy-50">Admin</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
