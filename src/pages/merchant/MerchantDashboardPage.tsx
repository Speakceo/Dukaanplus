import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { Users, Gift, TrendingUp, Repeat, QrCode, Sparkles } from 'lucide-react';
import { Spinner } from '@/components/ui/Feedback';

export function MerchantDashboardPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    newThisMonth: 0,
    repeatCustomers: 0,
    pointsIssued: 0,
    pointsRedeemed: 0,
    activeMemberships: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [noMerchant, setNoMerchant] = useState(false);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (!staffData) {
        setNoMerchant(true);
        setLoading(false);
        return;
      }

      const mId = (staffData as any).merchant_id;
      setMerchantId(mId);

      const { count: totalCustomers } = await supabase
        .from('customer_merchants')
        .select('*', { count: 'exact', head: true })
        .eq('merchant_id', mId);

      const { count: newThisMonth } = await supabase
        .from('customer_merchants')
        .select('*', { count: 'exact', head: true })
        .eq('merchant_id', mId)
        .gte('joined_at', new Date(new Date().setDate(1)).toISOString());

      const { count: repeatCustomers } = await supabase
        .from('customer_merchants')
        .select('*', { count: 'exact', head: true })
        .eq('merchant_id', mId)
        .gte('total_visits', 2);

      const { data: ledgerEarn } = await supabase
        .from('ledger')
        .select('points')
        .eq('merchant_id', mId)
        .eq('entry_type', 'earn');

      const { data: ledgerRedeem } = await supabase
        .from('ledger')
        .select('points')
        .eq('merchant_id', mId)
        .eq('entry_type', 'redeem');

      const pointsIssued = (ledgerEarn || []).reduce((s, e: any) => s + Math.abs(e.points), 0);
      const pointsRedeemed = (ledgerRedeem || []).reduce((s, e: any) => s + Math.abs(e.points), 0);

      const { data: txns } = await supabase
        .from('transactions')
        .select('*, customer_merchants(user_id)')
        .eq('merchant_id', mId)
        .order('created_at', { ascending: false })
        .limit(5);

      setRecentTransactions(txns || []);
      setStats({
        totalCustomers: totalCustomers || 0,
        newThisMonth: newThisMonth || 0,
        repeatCustomers: repeatCustomers || 0,
        pointsIssued,
        pointsRedeemed,
        activeMemberships: 0,
      });
      setLoading(false);
    })();
  }, [profile]);

  useEffect(() => {
    if (!loading && noMerchant) navigate('/app/merchant/onboarding');
  }, [loading, noMerchant, navigate]);

  if (loading || noMerchant) return <DashboardLayout activePage="dashboard"><Spinner className="py-20" /></DashboardLayout>;

  const statCards = [
    { label: 'Total customers', value: stats.totalCustomers, icon: Users, color: 'mint', change: `+${stats.newThisMonth} this month` },
    { label: 'Repeat customers', value: stats.repeatCustomers, icon: Repeat, color: 'violet', change: `${stats.totalCustomers > 0 ? Math.round(stats.repeatCustomers / stats.totalCustomers * 100) : 0}% retention` },
    { label: 'Points issued', value: stats.pointsIssued.toLocaleString('en-IN'), icon: TrendingUp, color: 'gold', change: 'All time' },
    { label: 'Points redeemed', value: stats.pointsRedeemed.toLocaleString('en-IN'), icon: Gift, color: 'mint', change: 'All time' },
  ];

  const colorMap = {
    mint: 'bg-mint-100 text-mint-600',
    violet: 'bg-violet-100 text-violet-600',
    gold: 'bg-gold-100 text-gold-600',
  };

  return (
    <DashboardLayout activePage="dashboard">
      <div className="space-y-6">
        <div>
          <h1 className="display text-3xl text-navy-800">Dashboard</h1>
          <p className="text-sm text-navy-400 mt-1">Overview of your loyalty programme performance</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat) => (
            <div key={stat.label} className="card p-5">
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[stat.color as keyof typeof colorMap]}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-navy-800 tabular-nums">{stat.value}</p>
              <p className="text-xs text-navy-400">{stat.label}</p>
              <p className="text-xs text-mint-600 mt-1">{stat.change}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button onClick={() => navigate('/app/merchant/qr')} className="card p-5 flex items-center gap-4 hover:shadow-navy-lg transition-shadow text-left">
            <div className="w-11 h-11 rounded-xl bg-mint-100 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-mint-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-navy-800">Counter QR</p>
              <p className="text-xs text-navy-400">Print the join code</p>
            </div>
          </button>
          <button onClick={() => navigate('/app/merchant/counter')} className="card p-5 flex items-center gap-4 hover:shadow-navy-lg transition-shadow text-left">
            <div className="w-11 h-11 rounded-xl bg-navy-100 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-navy-700" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-navy-800">Stamp a visit</p>
              <p className="text-xs text-navy-400">Scan a customer at the till</p>
            </div>
          </button>
          <button onClick={() => navigate('/app/merchant/reels')} className="card p-5 flex items-center gap-4 hover:shadow-navy-lg transition-shadow text-left">
            <div className="w-11 h-11 rounded-xl bg-gold-100 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-gold-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-navy-800">Make a reel</p>
              <p className="text-xs text-navy-400">Talk. We cut and caption.</p>
            </div>
          </button>
          <button onClick={() => navigate('/app/merchant/campaigns')} className="card p-5 flex items-center gap-4 hover:shadow-navy-lg transition-shadow text-left">
            <div className="w-11 h-11 rounded-xl bg-violet-100 flex items-center justify-center">
              <Gift className="w-5 h-5 text-violet-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-navy-800">Win them back</p>
              <p className="text-xs text-navy-400">WhatsApp the regulars</p>
            </div>
          </button>
        </div>

        {/* Recent transactions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-navy-800">Recent transactions</h2>
            <button onClick={() => navigate('/app/merchant/transactions')} className="text-sm text-mint-600 font-semibold">View all</button>
          </div>
          <div className="card overflow-hidden">
            {recentTransactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-navy-400">No transactions yet. When customers earn points, they'll appear here.</div>
            ) : (
              <div className="divide-y divide-navy-50">
                {recentTransactions.map((txn: any) => (
                  <div key={txn.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-mint-100 flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-mint-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-navy-800 capitalize">{txn.type}</p>
                        <p className="text-xs text-navy-400">₹{txn.amount} · {new Date(txn.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                      </div>
                    </div>
                    <span className="badge-mint badge">+{txn.points_earned} pts</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
