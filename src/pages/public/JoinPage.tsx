import { useState, useEffect } from 'react';
import { CheckCircle2, Coffee, ArrowRight, Loader2, PlusSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useHashRoute, parseRoute } from '@/lib/router';
import { Logo } from '@/components/ui/Logo';
import { Spinner } from '@/components/ui/Feedback';
import { PhoneFrame } from '@/components/public/PhoneShowcase';
import { detectPlatform, saveWalletPass } from '@/lib/walletPass';
import { InstallGuideOverlay } from '@/components/public/InstallGuideOverlay';
import { enrollInMerchant } from '@/lib/join';
import type { Merchant } from '@/lib/types';

const DEMO_MERCHANT_ID = '01ee689a-f66a-4c1a-ab32-ca5c3cc2e50e';
const DEMO_CREDENTIALS = { email: 'demo@minto.app', password: 'MintoDemo!2026' };

interface WalletState {
  id: string | null;
  balance: number;
  tier: string;
  stamps: number;
  goal: number;
  enrolled: boolean;
}

const EMPTY_WALLET: WalletState = { id: null, balance: 0, tier: 'Member', stamps: 0, goal: 0, enrolled: false };

function useWalletState(merchantId: string | undefined, userId: string | undefined) {
  const [wallet, setWallet] = useState<WalletState>(EMPTY_WALLET);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!merchantId || !userId) {
      setWallet(EMPTY_WALLET);
      setReady(true);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: cm } = await supabase
        .from('customer_merchants')
        .select('id, tier, wallets(balance), stamp_cards(stamps_earned, goal, completed)')
        .eq('merchant_id', merchantId)
        .eq('user_id', userId)
        .maybeSingle();
      if (cancelled) return;
      if (!cm) {
        setWallet(EMPTY_WALLET);
        setReady(true);
        return;
      }
      const row = cm as unknown as {
        id: string;
        tier: string;
        wallets: Array<{ balance: number }> | null;
        stamp_cards: Array<{ stamps_earned: number; goal: number; completed: boolean }> | null;
      };
      const w = row.wallets?.[0];
      const sc = row.stamp_cards?.find((s) => !s.completed);
      setWallet({
        id: row.id,
        balance: w?.balance ?? 0,
        tier: row.tier || 'Member',
        stamps: sc?.stamps_earned ?? 0,
        goal: sc?.goal ?? 0,
        enrolled: true,
      });
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [merchantId, userId]);

  return { wallet, ready, setWallet };
}

function JoinCustomerView({
  merchant,
  wallet,
  joining,
  joinError,
  onJoin,
  onSaved,
}: {
  merchant: Merchant;
  wallet: WalletState;
  joining: boolean;
  joinError: string | null;
  onJoin: () => void;
  onSaved: (msg: string) => void;
}) {
  const platform = detectPlatform();
  const color = merchant.brand_color || '#65D6B0';
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const result = await saveWalletPass(merchant.id, merchant.name, platform);
    setSaving(false);
    onSaved(result.ok ? result.message : result.message);
  };

  return (
    <div className="h-full flex flex-col px-4 pt-8 pb-4 animate-fade-in-up">
      <div className="rounded-2xl overflow-hidden shadow-navy bg-white">
        <div className="px-4 py-4" style={{ background: `linear-gradient(135deg, ${color}, #45C49D)` }}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-navy-800/70 tracking-widest uppercase">
              {merchant.name}
            </span>
            <span className="text-[10px] font-semibold text-navy-800 bg-white/60 px-2 py-0.5 rounded-full capitalize">
              {wallet.enrolled ? wallet.tier : 'Join'}
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-navy-900 tabular-nums">
            {wallet.balance} <span className="text-xs font-bold">points</span>
          </p>
          <p className="text-[11px] text-navy-800/70">{merchant.tagline || 'Loyalty programme'}</p>
        </div>
        <div className="bg-white px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs text-mint-600 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {wallet.enrolled ? 'Joined' : 'Counter QR scanned'}
          </span>
          <span className="text-[10px] text-navy-400">10 seconds, no app</span>
        </div>
      </div>

      {!wallet.enrolled && (
        <div className="card p-3.5 mt-3">
          <p className="text-sm font-bold text-navy-800">Join {merchant.name}</p>
          <p className="mt-0.5 text-xs text-navy-400">Your card lives in one wallet. Show it at this counter to stamp visits.</p>
          {joinError && <p className="mt-2 text-xs text-red-600">{joinError}</p>}
          <button onClick={onJoin} disabled={joining} className="btn-dark w-full mt-3 disabled:opacity-60">
            {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {joining ? 'Joining…' : 'Join this shop'}
          </button>
        </div>
      )}

      {wallet.enrolled && (
        <>
          <div className="card p-3.5 mt-3">
            <p className="text-sm font-bold text-navy-800">Add to your home screen</p>
            <p className="mt-0.5 text-xs text-navy-400">The card becomes an app icon — tap it any time, balance always live.</p>
            <div className="mt-3 space-y-2">
              <button onClick={handleSave} disabled={saving} className="btn-dark w-full disabled:opacity-60">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusSquare className="w-4 h-4" />}
                {platform === 'ios' ? 'Add to Home Screen' : 'Add to home screen'}
              </button>
            </div>
          </div>
          <div className="card p-3.5 mt-3">
            <p className="text-sm font-bold text-navy-800">What happens next</p>
            <div className="mt-2 space-y-2 text-xs text-navy-500">
              <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Earn points automatically on every visit</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Rewards and offers appear here</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Redeem with a one-time code at the counter</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PhoneGate({
  onReady,
}: {
  onReady: () => void;
}) {
  const { signUpWithPhone, signInWithPhone } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    let result = await signUpWithPhone(phone, password || phone.slice(-6).padEnd(6, '0'), name || 'Guest', 'customer');
    if (result.error) {
      result = await signInWithPhone(phone, password || phone.slice(-6).padEnd(6, '0'));
    }
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onReady();
  };

  return (
    <form onSubmit={submit} className="card p-4 space-y-3 mt-3">
      <p className="text-sm font-bold text-navy-800">Your number is the card</p>
      <p className="text-xs text-navy-400">Same phone at every shop. No app store.</p>
      <input
        className="input"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
      />
      <input
        className="input"
        placeholder="10-digit mobile"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        inputMode="tel"
        required
      />
      <input
        className="input"
        placeholder="Password (6+ characters)"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={6}
        required
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button type="submit" disabled={busy} className="btn-dark w-full disabled:opacity-60">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        Continue
      </button>
    </form>
  );
}

export function JoinPage() {
  const { route, navigate } = useHashRoute();
  const { query, segments } = parseRoute(route);
  const merchantKey = query.merchant || segments[1];
  const { user, loading: authLoading } = useAuth();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [gateTick, setGateTick] = useState(0);
  const isMobile = detectPlatform() !== 'desktop';
  const { wallet, ready, setWallet } = useWalletState(merchant?.id, user?.id);

  useEffect(() => {
    (async () => {
      if (!merchantKey) {
        setMerchant(null);
        setLoading(false);
        return;
      }
      const isUuid = /^[0-9a-f-]{36}$/i.test(merchantKey);
      const q = supabase.from('merchants').select('*');
      const { data } = isUuid
        ? await q.eq('id', merchantKey).maybeSingle()
        : await q.eq('slug', merchantKey).maybeSingle();
      setMerchant((data as Merchant) || null);
      setLoading(false);
    })();
  }, [merchantKey]);

  useEffect(() => {
    if (!merchant || user) return;
    if (merchant.id !== DEMO_MERCHANT_ID) return;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) await supabase.auth.signInWithPassword(DEMO_CREDENTIALS);
    });
  }, [merchant, user]);

  const join = async () => {
    if (!merchant || !user) return;
    setJoining(true);
    setJoinError(null);
    const { id, error } = await enrollInMerchant(merchant.id, user.id);
    setJoining(false);
    if (error || !id) {
      setJoinError(error || 'Could not join this shop');
      return;
    }
    setWallet({ ...EMPTY_WALLET, id, enrolled: true, tier: 'Member' });
  };

  if (loading || authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-navy-50"><Spinner /></div>;
  }

  if (!merchant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 px-6 text-center">
        <div>
          <Logo size={32} />
          <h1 className="mt-4 text-xl font-bold text-navy-800">This QR has expired</h1>
          <p className="mt-1.5 text-sm text-navy-400">Ask the merchant for their current counter QR and try again.</p>
        </div>
      </div>
    );
  }

  const color = merchant.brand_color || '#65D6B0';
  const overlay = savedMsg && (
    <InstallGuideOverlay
      result={savedMsg}
      platform={detectPlatform()}
      merchantName={merchant.name}
      accent={color}
      onClose={() => setSavedMsg(null)}
    />
  );

  const body = (
    <>
      {user ? (
        ready ? (
          <JoinCustomerView
            merchant={merchant}
            wallet={wallet}
            joining={joining}
            joinError={joinError}
            onJoin={join}
            onSaved={setSavedMsg}
          />
        ) : (
          <div className="flex justify-center py-16"><Spinner /></div>
        )
      ) : (
        <div className="px-4 pt-8">
          <p className="text-lg font-extrabold text-navy-800">You scanned {merchant.name}.</p>
          <p className="text-sm text-navy-400 mt-1">Enter your mobile to get the loyalty card.</p>
          <PhoneGate onReady={() => setGateTick((n) => n + 1)} />
        </div>
      )}
      {wallet.enrolled && (
        <div className="px-4 pb-6">
          <button onClick={() => navigate(wallet.id ? `/app/wallet/card/${wallet.id}` : '/app/wallet')} className="btn-secondary w-full">
            Open my wallet <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );

  if (isMobile) {
    return (
      <div className="min-h-screen bg-navy-50">
        <div className="pt-6 px-4 flex items-center justify-between">
          <Logo size={26} />
          <span className="text-[10px] font-semibold text-mint-600 tracking-wide uppercase">DUKAAN+</span>
        </div>
        {body}
        {overlay}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-50">
      <header className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          <Logo size={34} />
          <h1 className="mt-6 display text-3xl lg:text-4xl text-balance max-w-2xl">
            You just scanned {merchant.name}'s counter QR.
          </h1>
          <p className="mt-3 text-lg text-navy-500 max-w-2xl">
            On your phone this opens straight into the customer view below. Join, then show your card QR at the till.
          </p>
        </div>
      </header>
      <main className="container-dukaan px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-2 gap-8 max-w-4xl mx-auto items-start">
          <div className="space-y-4">
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '20' }}>
                  <Coffee className="w-5 h-5" style={{ color }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-navy-800">{merchant.name}</p>
                  <p className="text-xs text-navy-400">{merchant.tagline || merchant.industry}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-navy-500">
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-mint-500" /> Phone verified — the card is the number</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-mint-500" /> Loyalty card created on the spot</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-mint-500" /> Next visit: merchant scans your card QR</div>
              </div>
            </div>
            <button onClick={() => { window.location.hash = '/qr-demo'; }} className="btn-secondary w-full">
              Back to the live demo <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <PhoneFrame caption="What the customer sees immediately after scanning">
            {body}
          </PhoneFrame>
        </div>
      </main>
      {overlay}
      <span className="hidden">{gateTick}</span>
    </div>
  );
}
