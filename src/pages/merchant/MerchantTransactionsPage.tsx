import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { DataTable } from '@/components/ui/DataTable';
import { Plus, TrendingUp, Award } from 'lucide-react';
import type { Transaction } from '@/lib/types';

export function MerchantTransactionsPage() {
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({ amount: '', userId: '', type: 'purchase', note: '' });

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!staffData) { setLoading(false); return; }
      setMerchantId((staffData as any).merchant_id);

      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('merchant_id', (staffData as any).merchant_id)
        .order('created_at', { ascending: false })
        .limit(50);
      setTransactions((data as Transaction[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const awardPoints = async () => {
    if (!merchantId || !user || !form.userId || !form.amount) return;
    setError(null);
    setSuccess(null);

    const amount = parseFloat(form.amount);
    const idempotencyKey = `manual_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    // Calculate points based on programme
    const { data: program } = await supabase
      .from('loyalty_programs')
      .select('*')
      .eq('merchant_id', merchantId)
      .maybeSingle();

    const pointsPerRupee = (program as any)?.points_per_rupee || 1;
    const points = Math.floor(amount * pointsPerRupee);
    const stamps = (program as any)?.type === 'stamps' || (program as any)?.type === 'hybrid' ? 1 : 0;

    const { data, error: rpcError } = await supabase.rpc('process_earn', {
      p_merchant_id: merchantId,
      p_user_id: form.userId,
      p_amount: amount,
      p_points: 0,
      p_stamps: 0,
      p_transaction_type: form.type,
      p_idempotency_key: idempotencyKey,
      p_staff_id: user.id,
      p_note: form.note || 'Manual entry',
    });

    if (rpcError) {
      setError(rpcError.message);
    } else {
      const earned = (data as { points_earned?: number } | null)?.points_earned ?? points;
      setSuccess(`Awarded ${earned} points from the bill amount.`);
      setForm({ amount: '', userId: '', type: 'purchase', note: '' });
      setShowModal(false);
      // Refresh
      const { data: txns } = await supabase
        .from('transactions')
        .select('*')
        .eq('merchant_id', merchantId)
        .order('created_at', { ascending: false })
        .limit(50);
      setTransactions((txns as Transaction[]) || []);
    }
  };

  return (
    <DashboardLayout activePage="transactions">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Transactions</h1>
            <p className="text-sm text-navy-400 mt-1">{transactions.length} total transactions</p>
          </div>
          <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> Award points</Button>
        </div>

        {success && <div className="rounded-xl bg-mint-50 border border-mint-200 px-4 py-3 text-sm text-mint-700 flex items-center gap-2"><Award className="w-4 h-4" /> {success}</div>}

        {loading ? (
          <Spinner className="py-20" />
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="w-8 h-8" />}
            title="No transactions yet"
            description="Award points to customers when they make a purchase."
            action={<Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> Award points</Button>}
          />
        ) : (
          <DataTable
            columns={[
              { key: 'created_at', label: 'Date', render: (row) => new Date(row.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) },
              { key: 'type', label: 'Type', render: (row) => <span className="capitalize badge-navy badge">{row.type}</span> },
              { key: 'amount', label: 'Amount', render: (row) => `₹${row.amount}` },
              { key: 'points_earned', label: 'Points', render: (row) => <span className="font-bold text-mint-600">+{row.points_earned}</span> },
              { key: 'note', label: 'Note', render: (row) => row.note || '—' },
            ]}
            data={transactions}
          />
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Award points to customer">
        <div className="space-y-4">
          <Input label="Customer user ID" required value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} placeholder="Paste customer QR or ID" hint="The customer's DUKAAN+ user ID from their QR code" />
          <Input label="Purchase amount (₹)" type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="500" />
          <Select label="Transaction type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="purchase">Purchase</option>
            <option value="visit">Visit</option>
            <option value="manual">Manual adjustment</option>
          </Select>
          <Input label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Birthday bonus, etc." />
          {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
          <Button className="w-full" onClick={awardPoints} disabled={!form.userId || !form.amount}>Award points</Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
