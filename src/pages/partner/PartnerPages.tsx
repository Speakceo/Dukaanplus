import { useState, useEffect } from 'react';
import { PartnerLayout } from '@/components/partner/PartnerLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { DataTable } from '@/components/ui/DataTable';
import { Plus, Users, Percent, TrendingUp, Handshake, ArrowRight } from 'lucide-react';
import type { PartnerReferral, Commission, Partner, Merchant } from '@/lib/types';

export function PartnerDashboardPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ business_name: '', contact_name: '', contact_email: '', contact_phone: '', notes: '' });

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: p } = await supabase.from('partners').select('*').eq('user_id', profile.id).maybeSingle();
      setPartner(p as Partner | null);
      if (p) {
        const [{ data: refs }, { data: comms }] = await Promise.all([
          supabase.from('partner_referrals').select('*').eq('partner_id', (p as Partner).id).order('created_at', { ascending: false }),
          supabase.from('commissions').select('*').eq('partner_id', (p as Partner).id).order('created_at', { ascending: false }),
        ]);
        setReferrals((refs as PartnerReferral[]) || []);
        setCommissions((comms as Commission[]) || []);
      }
      setLoading(false);
    })();
  }, [profile]);

  const createLead = async () => {
    if (!partner) return;
    await supabase.from('partner_referrals').insert({
      partner_id: partner.id,
      business_name: form.business_name,
      contact_name: form.contact_name,
      contact_email: form.contact_email,
      contact_phone: form.contact_phone,
      notes: form.notes,
      status: 'lead',
    });
    setShowModal(false);
    setForm({ business_name: '', contact_name: '', contact_email: '', contact_phone: '', notes: '' });
    const { data } = await supabase.from('partner_referrals').select('*').eq('partner_id', partner.id).order('created_at', { ascending: false });
    setReferrals((data as PartnerReferral[]) || []);
  };

  if (loading) return <PartnerLayout activePage="dashboard"><Spinner className="py-20" /></PartnerLayout>;

  const totalCommission = commissions.reduce((s, c) => s + c.amount, 0);
  const paidCommission = commissions.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0);
  const onboarded = referrals.filter(r => r.status === 'onboarded').length;

  return (
    <PartnerLayout activePage="dashboard">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Partner dashboard</h1>
            <p className="text-sm text-navy-400 mt-1">Track your leads, accounts and commissions</p>
          </div>
          <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> New lead</Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total leads', value: referrals.length, icon: Users, color: 'mint' },
            { label: 'Onboarded', value: onboarded, icon: Handshake, color: 'violet' },
            { label: 'Total commission', value: `₹${totalCommission.toLocaleString('en-IN')}`, icon: Percent, color: 'gold' },
            { label: 'Paid out', value: `₹${paidCommission.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'mint' },
          ].map((stat) => {
            const colors: Record<string, string> = { mint: 'bg-mint-100 text-mint-600', violet: 'bg-violet-100 text-violet-600', gold: 'bg-gold-100 text-gold-600' };
            return (
              <div key={stat.label} className="card p-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[stat.color]}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-navy-800">{stat.value}</p>
                <p className="text-xs text-navy-400">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {partner && (
          <div className="card p-5 bg-navy-800 text-white">
            <p className="text-sm text-navy-300">Your referral code</p>
            <p className="text-2xl font-extrabold font-mono tracking-wider mt-1">{partner.referral_code}</p>
            <p className="text-xs text-navy-300 mt-2">Share this code with businesses. They get a discount, you earn 15% recurring commission.</p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-navy-800">Recent leads</h2>
            <button onClick={() => navigate('/app/partner/leads')} className="text-sm text-mint-600 font-semibold">View all</button>
          </div>
          {referrals.length === 0 ? (
            <EmptyState icon={<Users className="w-8 h-8" />} title="No leads yet" description="Create your first lead to start earning commission." action={<Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> New lead</Button>} />
          ) : (
            <DataTable
              columns={[
                { key: 'business_name', label: 'Business', render: (r) => r.business_name },
                { key: 'contact_name', label: 'Contact', render: (r) => r.contact_name || '—' },
                { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'onboarded' ? 'badge-mint' : r.status === 'rejected' ? 'badge-red' : 'badge-navy'}`}>{r.status}</span> },
                { key: 'created_at', label: 'Created', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) },
              ]}
              data={referrals.slice(0, 5)}
            />
          )}
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New lead">
        <div className="space-y-4">
          <Input label="Business name" required value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} placeholder="Cafe Aroma" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Contact name" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            <Input label="Contact phone" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
          </div>
          <Input label="Contact email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <Button className="w-full" onClick={createLead} disabled={!form.business_name}>Create lead</Button>
        </div>
      </Modal>
    </PartnerLayout>
  );
}

export function PartnerLeadsPage() {
  return <PartnerDashboardPage />;
}

export function PartnerAccountsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Merchant[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: p } = await supabase.from('partners').select('id').eq('user_id', profile.id).maybeSingle();
      if (p) {
        const { data } = await supabase.from('merchants').select('*').eq('partner_id', (p as any).id).order('created_at', { ascending: false });
        setAccounts((data as Merchant[]) || []);
      }
      setLoading(false);
    })();
  }, [profile]);

  if (loading) return <PartnerLayout activePage="accounts"><Spinner className="py-20" /></PartnerLayout>;

  return (
    <PartnerLayout activePage="accounts">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Accounts</h1>
        {accounts.length === 0 ? (
          <EmptyState icon={<Handshake className="w-8 h-8" />} title="No accounts yet" description="Businesses you onboard will appear here." />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {accounts.map((m) => (
              <div key={m.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-navy-800" style={{ backgroundColor: m.brand_color }}>
                    {m.name[0]}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-navy-800">{m.name}</h3>
                    <p className="text-xs text-navy-400">{m.industry} · {m.plan_id}</p>
                  </div>
                  <span className={`badge ${m.status === 'active' ? 'badge-mint' : 'badge-gold'}`}>{m.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PartnerLayout>
  );
}

export function PartnerCommissionsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [commissions, setCommissions] = useState<Commission[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: p } = await supabase.from('partners').select('id').eq('user_id', profile.id).maybeSingle();
      if (p) {
        const { data } = await supabase.from('commissions').select('*').eq('partner_id', (p as any).id).order('created_at', { ascending: false });
        setCommissions((data as Commission[]) || []);
      }
      setLoading(false);
    })();
  }, [profile]);

  if (loading) return <PartnerLayout activePage="commissions"><Spinner className="py-20" /></PartnerLayout>;

  const total = commissions.reduce((s, c) => s + c.amount, 0);
  const paid = commissions.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0);

  return (
    <PartnerLayout activePage="commissions">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Commissions</h1>
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-5"><p className="text-2xl font-extrabold text-navy-800">₹{total.toLocaleString('en-IN')}</p><p className="text-xs text-navy-400">Total earned</p></div>
          <div className="card p-5"><p className="text-2xl font-extrabold text-mint-600">₹{paid.toLocaleString('en-IN')}</p><p className="text-xs text-navy-400">Paid out</p></div>
          <div className="card p-5"><p className="text-2xl font-extrabold text-gold-600">₹{(total - paid).toLocaleString('en-IN')}</p><p className="text-xs text-navy-400">Pending</p></div>
        </div>
        {commissions.length === 0 ? (
          <EmptyState icon={<Percent className="w-8 h-8" />} title="No commissions yet" description="Earn 15% recurring commission on every merchant you onboard." />
        ) : (
          <DataTable
            columns={[
              { key: 'created_at', label: 'Date', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN') },
              { key: 'type', label: 'Type', render: (r) => <span className="capitalize">{r.type}</span> },
              { key: 'amount', label: 'Amount', render: (r) => `₹${r.amount.toLocaleString('en-IN')}` },
              { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'paid' ? 'badge-mint' : 'badge-gold'}`}>{r.status}</span> },
            ]}
            data={commissions}
          />
        )}
      </div>
    </PartnerLayout>
  );
}
