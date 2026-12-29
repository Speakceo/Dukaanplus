import { useState, useEffect } from 'react';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { Star, ArrowRight, Plus } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import type { CustomerMerchant, Merchant, Wallet as WalletType } from '@/lib/types';

export function WalletCardsPage() {
  const { user } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<(CustomerMerchant & { merchants: Merchant; wallets: WalletType | null })[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('customer_merchants')
      .select('*, merchants(*), wallets(*)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false })
      .then(({ data }) => {
        setCards((data as unknown as (CustomerMerchant & { merchants: Merchant; wallets: WalletType | null })[]) || []);
        setLoading(false);
      });
  }, [user]);

  return (
    <WalletLayout activeTab="cards">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-navy-800">My cards</h1>
          <button onClick={() => navigate('/app/wallet/scan')} className="btn-primary btn-sm">
            <Plus className="w-4 h-4" /> Join
          </button>
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : cards.length === 0 ? (
          <EmptyState
            icon={<Star className="w-8 h-8" />}
            title="No loyalty cards yet"
            description="Scan a merchant's QR code to start collecting rewards."
            action={<button onClick={() => navigate('/app/wallet/scan')} className="btn-primary"><Plus className="w-4 h-4" /> Scan QR code</button>}
          />
        ) : (
          <div className="space-y-3">
            {cards.map((card) => (
              <button
                key={card.id}
                onClick={() => navigate(`/app/wallet/card/${card.id}`)}
                className="w-full text-left rounded-2xl p-5 text-white shadow-navy hover:shadow-navy-lg transition-all hover:scale-[1.01] active:scale-[0.99]"
                style={{ background: `linear-gradient(135deg, ${card.merchants.brand_color}DD, ${card.merchants.brand_color}99)` }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium opacity-80">{card.merchants.name}</p>
                    <p className="text-3xl font-extrabold mt-1">{(card.wallets?.balance || 0).toLocaleString('en-IN')}</p>
                    <p className="text-xs opacity-70">points · {card.tier}</p>
                  </div>
                  {card.tier !== 'standard' && (
                    <span className="badge bg-white/20 text-white">
                      <Star className="w-3 h-3" /> {card.tier}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs opacity-80">
                    <span>{card.total_visits} visits</span>
                    <span>·</span>
                    <span>₹{card.total_spent.toLocaleString('en-IN')}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 opacity-60" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </WalletLayout>
  );
}
