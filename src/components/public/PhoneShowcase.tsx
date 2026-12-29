import { Coffee, Gift, MapPin, Star, TrendingUp, Wallet, QrCode, CheckCircle2, PlusSquare } from 'lucide-react';
import type { ReactNode } from 'react';

export const DEMO_MERCHANT = {
  name: 'Brew & Co',
  tagline: 'Speciality coffee — Indiranagar',
  accent: '#65D6B0',
  program: 'Brew Club',
  tier: 'Gold',
  points: 120,
  stamps: 8,
  goal: 10,
  visits: 14,
};

export function PhoneFrame({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[280px] sm:w-[300px] rounded-[2.5rem] bg-navy-900 p-2 shadow-navy-lg border border-navy-700">
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-5 bg-navy-900 rounded-b-xl z-20" />
        <div className="rounded-[2rem] overflow-hidden bg-navy-50 relative" style={{ height: 520 }}>
          <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-6 pt-1.5 text-[10px] font-semibold text-navy-700">
            <span>9:41</span>
            <span className="tabular-nums">5G · 87%</span>
          </div>
          <div className="h-full overflow-y-auto scrollbar-thin">{children}</div>
        </div>
      </div>
      {caption && <p className="mt-3 text-xs text-navy-400 text-center max-w-[280px]">{caption}</p>}
    </div>
  );
}

function WalletHomeScreen() {
  return (
    <div className="px-4 pt-8 pb-4 space-y-4">
      <div>
        <p className="text-xs text-navy-400">Welcome back,</p>
        <p className="text-lg font-extrabold text-navy-800">Aarav</p>
      </div>

      <div className="gradient-mint rounded-2xl p-4 text-navy-800 shadow-mint">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-medium opacity-80">Total points across all cards</p>
            <p className="text-2xl font-extrabold mt-0.5 tabular-nums">1,240</p>
          </div>
          <Wallet className="w-6 h-6 opacity-50" />
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px]">
          <div className="w-1.5 h-1.5 rounded-full bg-navy-800" />
          <span className="font-semibold">3 active cards</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: MapPin, label: 'Scan QR', bg: 'bg-mint-100', fg: 'text-mint-600' },
          { icon: Gift, label: 'Rewards', bg: 'bg-violet-100', fg: 'text-violet-600' },
          { icon: TrendingUp, label: 'Alerts', bg: 'bg-gold-100', fg: 'text-gold-600' },
        ].map((a) => (
          <div key={a.label} className="card p-3 flex flex-col items-center gap-1.5">
            <div className={`w-8 h-8 rounded-lg ${a.bg} flex items-center justify-center`}>
              <a.icon className={`w-4 h-4 ${a.fg}`} />
            </div>
            <span className="text-[10px] font-semibold text-navy-700">{a.label}</span>
          </div>
        ))}
      </div>

      <div>
        <p className="text-sm font-bold text-navy-800 mb-2">My loyalty cards</p>
        <div className="space-y-2">
          {[
            { name: DEMO_MERCHANT.name, points: '1,240', tier: 'Gold', color: DEMO_MERCHANT.accent, icon: Coffee },
            { name: 'Glow Salon', points: '8/10', tier: 'stamps', color: '#F7C948', icon: Star },
            { name: 'FitZone Gym', points: 'VIP', tier: 'membership', color: '#8B5CF6', icon: TrendingUp },
          ].map((card) => (
            <div key={card.name} className="rounded-xl p-3.5 text-white shadow-navy" style={{ background: `linear-gradient(135deg, ${card.color}DD, ${card.color}99)` }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] opacity-80">{card.name}</p>
                  <p className="text-lg font-extrabold tabular-nums">{card.points}</p>
                  <p className="text-[9px] opacity-70">{card.tier} tier</p>
                </div>
                <card.icon className="w-4 h-4 opacity-80" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-bold text-navy-800 mb-2">Nearby</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="card p-3">
            <div className="w-8 h-8 rounded-lg bg-mint-100 flex items-center justify-center mb-1">
              <Coffee className="w-4 h-4 text-mint-600" />
            </div>
            <p className="text-[11px] font-semibold text-navy-800 truncate">Brew & Co</p>
            <p className="text-[9px] text-navy-400">0.4 km away</p>
          </div>
          <div className="card p-3">
            <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center mb-1">
              <QrCode className="w-4 h-4 text-violet-600" />
            </div>
            <p className="text-[11px] font-semibold text-navy-800 truncate">FitZone</p>
            <p className="text-[9px] text-navy-400">1.2 km away</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScanScreen() {
  return (
    <div className="h-full flex flex-col bg-navy-900">
      <div className="px-5 pt-9 pb-3">
        <p className="text-sm font-semibold text-white">Scan to join or earn</p>
        <p className="text-[11px] text-navy-300 mt-0.5">Point at the merchant's counter QR</p>
      </div>
      <div className="relative flex-1 bg-navy-800">
        <img src="/hero-cafe-scan.webp" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-36 h-36 rounded-2xl border-2 border-mint-400/80 shadow-[0_0_0_9999px_rgba(10,21,37,0.45)]" />
        </div>
        <div className="absolute bottom-3 inset-x-0 flex justify-center">
          <div className="bg-white/10 backdrop-blur px-3 py-1.5 rounded-full text-[10px] text-white">Brew & Co · Gold member</div>
        </div>
      </div>
      <div className="px-4 py-3 bg-navy-900 grid grid-cols-2 gap-2">
        <div className="card p-2.5 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-mint-500 flex-shrink-0" />
          <p className="text-[10px] text-navy-600">8/10 stamps at Glow Salon</p>
        </div>
        <div className="card p-2.5 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-mint-500 flex-shrink-0" />
          <p className="text-[10px] text-navy-600">120 pts at Brew & Co</p>
        </div>
      </div>
    </div>
  );
}

function CardDetailScreen() {
  return (
    <div className="px-4 pt-8 pb-4 space-y-3">
      <div className="rounded-2xl p-4 text-white shadow-navy" style={{ background: `linear-gradient(135deg, ${DEMO_MERCHANT.accent}DD, ${DEMO_MERCHANT.accent}99)` }}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] opacity-80">{DEMO_MERCHANT.program} · {DEMO_MERCHANT.name}</p>
            <p className="text-xl font-extrabold tabular-nums">{DEMO_MERCHANT.points} points</p>
            <p className="text-[9px] opacity-70">{DEMO_MERCHANT.tier} tier</p>
          </div>
          <Star className="w-5 h-5 opacity-80" />
        </div>
        <div className="mt-3 flex items-center gap-2 text-[10px] opacity-80">
          <span>{DEMO_MERCHANT.visits} visits</span>
          <span>·</span>
          <span>₹4,120 spent</span>
        </div>
      </div>

      <div className="card p-3.5">
        <p className="text-xs font-bold text-navy-800">Progress to next reward</p>
        <div className="mt-2 h-2 rounded-full bg-navy-100 overflow-hidden">
          <div className="h-full rounded-full bg-mint-400" style={{ width: '80%' }} />
        </div>
        <p className="mt-1.5 text-[10px] text-navy-400">2 stamps to next free coffee</p>
      </div>

      <div className="card p-3.5">
        <p className="text-xs font-bold text-navy-800">Available rewards</p>
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-navy-600">Free flat white</span>
            <span className="text-[10px] font-semibold text-mint-600">100 pts</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-navy-600">Cake slice upgrade</span>
            <span className="text-[10px] font-semibold text-mint-600">250 pts</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function HomeScreenInstallScreen() {
  return (
    <div className="px-4 pt-8 pb-4 space-y-3 animate-fade-in-up">
      <div className="card p-3.5">
        <p className="text-xs font-bold text-navy-800">Add Brew &amp; Co to your home screen?</p>
        <p className="mt-1 text-[10px] text-navy-400">Opens full-screen like an app. Balance always live.</p>
        <div className="mt-3 flex gap-2">
          <div className="flex-1 rounded-lg bg-navy-800 text-white text-[11px] font-semibold text-center py-2">Install</div>
          <div className="flex-1 rounded-lg border border-navy-200 text-navy-500 text-[11px] font-semibold text-center py-2">Cancel</div>
        </div>
      </div>

      <div>
        <p className="text-[10px] font-semibold text-navy-400 uppercase tracking-wide mb-1.5">After installing</p>
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: PlusSquare, label: 'DUKAAN+' },
            { icon: Coffee, label: 'Brew' },
            { icon: Star, label: 'Glow' },
            { icon: TrendingUp, label: 'FitZone' },
          ].map((app) => (
            <div key={app.label} className="flex flex-col items-center gap-1">
              <div className="w-11 h-11 rounded-xl bg-white border border-navy-100 shadow-navy flex items-center justify-center">
                <app.icon className="w-5 h-5 text-mint-600" />
              </div>
              <span className="text-[8px] font-medium text-navy-600">{app.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export type ShowcaseScreen = 'home' | 'scan' | 'card' | 'install';

export function PhoneShowcase({ screen, caption }: { screen: ShowcaseScreen; caption?: string }) {
  return (
    <PhoneFrame caption={caption}>
      {screen === 'home' && <WalletHomeScreen />}
      {screen === 'scan' && <ScanScreen />}
      {screen === 'card' && <CardDetailScreen />}
      {screen === 'install' && <HomeScreenInstallScreen />}
    </PhoneFrame>
  );
}
