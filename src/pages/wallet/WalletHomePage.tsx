import { useState, useEffect } from 'react';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { Gift, TrendingUp, MapPin, Star, Coffee, ArrowRight, Plus, Wallet } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import type { CustomerMerchant, Merchant, Wallet as WalletType, Notification, StampCard } from '@/lib/types';

export function WalletHomePage() {
  const { user, profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<(CustomerMerchant & { merchants: Merchant; wallets: WalletType | null })[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [nearbyMerchants, setNearbyMerchants] = useState<Merchant[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: cardsData } = await supabase
        .from('customer_merchants')
        .select('*, merchants(*), wallets(*)')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false });
      setCards((cardsData as unknown as (CustomerMerchant & { merchants: Merchant; wallets: WalletType | null })[]) || []);

      const { data: notifs } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      setNotifications((notifs as Notification[]) || []);

      const { data: nearby } = await supabase
        .from('merchants')
        .select('*')
        .in('status', ['trial', 'active'])
        .limit(6);
      setNearbyMerchants((nearby as Merchant[]) || []);

      setLoading(false);
    })();
  }, [user]);

  const totalPoints = cards.reduce((sum, c) => sum + (c.wallets?.balance || 0), 0);
  const totalCards = cards.length;

  return (
    <WalletLayout activeTab="home">
      <div className="p-4 space-y-5">
        {/* Greeting */}
        <div>
          <p className="text-sm text-navy-400">Welcome back,</p>
          <h1 className="display text-3xl text-navy-800">{profile?.full_name || 'there'}</h1>
        </div>

        {/* Total points card */}
        <div className="rounded-[1.6rem] bg-navy-800 p-5 text-navy-50 shadow-navy">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-80">Total points across all cards</p>
              <p className="text-3xl font-extrabold mt-1 tabular-nums">{totalPoints.toLocaleString('en-IN')}</p>
            </div>
            <Wallet className="w-8 h-8 opacity-50" />
          </div>
          <div className="mt-4 flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-mint-400" />
              <span className="font-semibold">{totalCards} active {totalCards === 1 ? 'card' : 'cards'}</span>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-3">
          <button onClick={() => navigate('/app/wallet/scan')} className="card p-4 flex flex-col items-center gap-2 hover:shadow-navy-lg transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-mint-600" />
            </div>
            <span className="text-xs font-semibold text-navy-700">Scan QR</span>
          </button>
          <button onClick={() => navigate('/app/wallet/cards')} className="card p-4 flex flex-col items-center gap-2 hover:shadow-navy-lg transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
              <Gift className="w-5 h-5 text-violet-600" />
            </div>
            <span className="text-xs font-semibold text-navy-700">Rewards</span>
          </button>
          <button onClick={() => navigate('/app/wallet/notifications')} className="card p-4 flex flex-col items-center gap-2 hover:shadow-navy-lg transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-gold-100 flex items-center justify-center relative">
              <TrendingUp className="w-5 h-5 text-gold-600" />
              {notifications.filter(n => !n.is_read).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {notifications.filter(n => !n.is_read).length}
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-navy-700">Alerts</span>
          </button>
        </div>

        {/* My loyalty cards */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-navy-800">My loyalty cards</h2>
            <button onClick={() => navigate('/app/wallet/cards')} className="text-sm text-mint-600 font-semibold">View all</button>
          </div>
          {loading ? (
            <Spinner className="py-10" />
          ) : cards.length === 0 ? (
            <EmptyState
              icon={<Coffee className="w-8 h-8" />}
              title="No cards yet"
              description="Scan a merchant's QR code to join their loyalty programme."
              action={<button onClick={() => navigate('/app/wallet/scan')} className="btn-primary btn-sm"><Plus className="w-4 h-4" /> Scan QR</button>}
            />
          ) : (
            <div className="space-y-3">
              {cards.slice(0, 3).map((card) => (
                <button
                  key={card.id}
                  onClick={() => navigate(`/app/wallet/card/${card.id}`)}
                  className="w-full text-left rounded-2xl p-5 text-white shadow-navy hover:shadow-navy-lg transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: `linear-gradient(135deg, ${card.merchants.brand_color}DD, ${card.merchants.brand_color}99)` }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium opacity-80">{card.merchants.name}</p>
                      <p className="text-2xl font-extrabold mt-1 tabular-nums">{(card.wallets?.balance || 0).toLocaleString('en-IN')}</p>
                      <p className="text-xs opacity-70">points · {card.tier} tier</p>
                    </div>
                    {card.tier !== 'standard' && (
                      <span className="badge bg-white/20 text-white">
                        <Star className="w-3 h-3" /> {card.tier}
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-xs opacity-80">
                    <span>{card.total_visits} visits</span>
                    <span>·</span>
                    <span>₹{card.total_spent.toLocaleString('en-IN')} spent</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Nearby offers */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Nearby businesses</h2>
          {nearbyMerchants.length === 0 ? (
            <p className="text-sm text-navy-400">No businesses nearby yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {nearbyMerchants.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  onClick={() => navigate(`/app/wallet/join/${m.id}`)}
                  className="card p-4 text-left hover:shadow-navy-lg transition-shadow"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2" style={{ backgroundColor: m.brand_color + '20' }}>
                    <Coffee className="w-5 h-5" style={{ color: m.brand_color }} />
                  </div>
                  <p className="text-sm font-semibold text-navy-800 truncate">{m.name}</p>
                  <p className="text-xs text-navy-400">{m.industry}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </WalletLayout>
  );
}
