import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Users, Search, ArrowRight, Star } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { DataTable } from '@/components/ui/DataTable';
import { useHashRoute } from '@/lib/router';
import type { CustomerMerchant, Profile as ProfileType, Wallet as WalletType } from '@/lib/types';

export function MerchantCustomersPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<(CustomerMerchant & { wallets: WalletType | null })[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!staffData) { setLoading(false); return; }

      const { data } = await supabase
        .from('customer_merchants')
        .select('*, wallets(*)')
        .eq('merchant_id', (staffData as any).merchant_id)
        .order('joined_at', { ascending: false });
      setCustomers((data as any) || []);
      setLoading(false);
    })();
  }, [profile]);

  const filtered = customers.filter(c => {
    if (!search) return true;
    return c.tier.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <DashboardLayout activePage="customers">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Customers</h1>
          <p className="text-sm text-navy-400 mt-1">{customers.length} total customers</p>
        </div>

        <Input placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="w-4 h-4" />} />

        {loading ? (
          <Spinner className="py-20" />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title="No customers yet"
            description="Share your QR code so customers can join your loyalty programme."
          />
        ) : (
          <DataTable
            columns={[
              {
                key: 'tier',
                label: 'Tier',
                render: (row) => (
                  <div className="flex items-center gap-2">
                    {row.tier !== 'standard' && <Star className="w-3.5 h-3.5 text-gold-500" />}
                    <span className="font-medium capitalize">{row.tier}</span>
                  </div>
                ),
              },
              {
                key: 'wallets',
                label: 'Points',
                render: (row) => <span className="font-bold text-mint-600">{(row as any).wallets?.balance || 0}</span>,
              },
              {
                key: 'total_visits',
                label: 'Visits',
                render: (row) => row.total_visits,
              },
              {
                key: 'total_spent',
                label: 'Total spent',
                render: (row) => `₹${row.total_spent.toLocaleString('en-IN')}`,
              },
              {
                key: 'last_visit_at',
                label: 'Last visit',
                render: (row) => row.last_visit_at ? new Date(row.last_visit_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—',
              },
              {
                key: 'joined_at',
                label: 'Joined',
                render: (row) => new Date(row.joined_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
              },
            ]}
            data={filtered}
            emptyMessage="No customers match your search"
          />
        )}
      </div>
    </DashboardLayout>
  );
}
