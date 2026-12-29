import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useHashRoute } from '@/lib/router';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Store, Wallet, Handshake, Shield, ArrowRight, Phone, Mail, Lock, User } from 'lucide-react';
import type { UserRole } from '@/lib/types';
import { homePathForRole } from '@/lib/roles';
import { parseRoute } from '@/lib/router';

interface AuthPageProps {
  mode: 'signin' | 'signup';
}

const roleOptions: { role: UserRole; label: string; icon: typeof Store; desc: string; path: string }[] = [
  { role: 'merchant_owner', label: 'Business owner', icon: Store, desc: 'Run a loyalty programme for your shop', path: '/app/merchant' },
  { role: 'customer', label: 'Customer', icon: Wallet, desc: 'Collect rewards from shops you love', path: '/app/wallet' },
  { role: 'partner', label: 'Partner / Reseller', icon: Handshake, desc: 'Earn commission by onboarding merchants', path: '/app/partner' },
];

export function AuthPage({ mode }: AuthPageProps) {
  const { signIn, signUp, signInWithPhone, signUpWithPhone } = useAuth();
  const { navigate, route } = useHashRoute();
  const intended = parseRoute(route).query.as;
  const [method, setMethod] = useState<'phone' | 'email'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    intended === 'customer' ? 'customer' : intended === 'partner' ? 'partner' : 'merchant_owner',
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    if (mode === 'signin') {
      const { error, role } = method === 'phone'
        ? await signInWithPhone(phone, password)
        : await signIn(email, password);
      setLoading(false);
      if (error) {
        setError(error);
      } else {
        navigate(homePathForRole(role));
      }
    } else {
      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        setLoading(false);
        return;
      }
      const { error, role } = method === 'phone'
        ? await signUpWithPhone(phone, password, name, selectedRole)
        : await signUp(email, password, name, selectedRole);
      setLoading(false);
      if (error) {
        setError(error);
      } else {
        navigate(homePathForRole(role || selectedRole));
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-navy-50">
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-navy-800 text-navy-50">
        <img src="/hero-cafe-scan.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/80 to-navy-950/45" />
        <div className="relative flex flex-col justify-between p-12 w-full">
          <button onClick={() => navigate('/')}><Logo size={36} dark /></button>
          <div>
            <h2 className="display text-4xl leading-tight text-balance">
              {mode === 'signin' ? 'Back to the counter.' : 'Your QR goes live today.'}
            </h2>
            <p className="mt-4 text-navy-200 max-w-sm leading-relaxed">
              {mode === 'signin'
                ? 'Sign in to manage loyalty, campaigns and the customers who keep coming back.'
                : 'One scan at the counter. One wallet for every shop. No app download for customers.'}
            </p>
          </div>
          <p className="text-xs text-navy-400">© 2026 DUKAAN+ Technologies Pvt. Ltd.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <button onClick={() => navigate('/')}><Logo size={32} /></button>
          </div>

          <h1 className="display text-3xl text-navy-800">
            {mode === 'signin' ? 'Sign in' : 'Create your account'}
          </h1>
          <p className="mt-2 text-sm text-navy-500">
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => navigate(mode === 'signin' ? '/signup' : '/signin')}
              className="font-semibold text-navy-800 hover:underline"
            >
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>

          <div className="mt-6 p-1 rounded-full bg-navy-100 grid grid-cols-2">
            {(['phone', 'email'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMethod(m); setError(null); }}
                className={`flex items-center justify-center gap-2 py-2 rounded-full text-sm font-semibold transition-all ${method === m ? 'bg-white text-navy-800 shadow-navy' : 'text-navy-500 hover:text-navy-700'}`}
              >
                {m === 'phone' ? <Phone className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                {m === 'phone' ? 'Mobile number' : 'Email'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <Input
                label="Full name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Sharma"
                icon={<User className="w-4 h-4" />}
              />
            )}
            {method === 'phone' ? (
              <Input
                label="Mobile number"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                icon={<Phone className="w-4 h-4" />}
              />
            ) : (
              <Input
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                icon={<Mail className="w-4 h-4" />}
              />
            )}
            <Input
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4" />}
            />

            {mode === 'signup' && (
              <div>
                <label className="label">I am a...</label>
                <div className="grid grid-cols-1 gap-2">
                  {roleOptions.map((r) => (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => setSelectedRole(r.role)}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${selectedRole === r.role ? 'border-navy-800 bg-white ring-2 ring-navy-800/10' : 'border-navy-200 hover:border-navy-400'}`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${selectedRole === r.role ? 'bg-navy-800 text-navy-50' : 'bg-navy-100 text-navy-500'}`}>
                        <r.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-navy-800">{r.label}</p>
                        <p className="text-xs text-navy-400">{r.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" loading={loading}>
              {mode === 'signin' ? 'Sign in' : 'Create account'}
              <ArrowRight className="w-4 h-4" />
            </Button>

            {method === 'phone' && (
              <p className="text-center text-xs text-navy-400">
                Your mobile number is your identity — one number, every loyalty card.
              </p>
            )}
          </form>

          <div className="mt-6 flex items-center justify-between text-xs text-navy-400">
            <button onClick={() => navigate('/')} className="hover:text-navy-600">← Back to home</button>
            <button onClick={() => navigate('/app/admin')} className="flex items-center gap-1 hover:text-navy-600">
              <Shield className="w-3 h-3" /> Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
