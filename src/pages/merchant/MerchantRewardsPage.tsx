import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Plus, Gift, Edit, Trash2, Sparkles, Star, Ticket, Coffee, RotateCcw, Crown, PartyPopper, Clock } from 'lucide-react';
import type { Reward } from '@/lib/types';

type RewardForm = typeof emptyForm;

const emptyForm = {
  name: '', description: '', points_cost: 50, stamp_cost: 0,
  type: 'discount' as Reward['type'], value: '', min_tier: 'standard',
  quantity: null as number | null, is_active: true,
};

interface OfferTemplate {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  blurb: string;
  badge: string;
  form: Partial<RewardForm>;
}

const OFFER_TEMPLATES: OfferTemplate[] = [
  { id: 'buy-n-get-1', icon: Coffee, label: 'Buy 5, get 1 free', blurb: 'Classic punch-card offer on any item you choose.', badge: 'Most popular',
    form: { name: 'Buy 5 get 1 free', description: 'Buy 5, your 6th one is on us!', points_cost: 0, stamp_cost: 5, type: 'free_item', value: 'Any 1 item free' } },
  { id: 'percent-off', icon: Ticket, label: '% off next visit', blurb: 'Percentage discount on the next bill.', badge: 'Quick win',
    form: { name: '20% off your next visit', description: 'Show this at the counter on your next visit.', points_cost: 100, stamp_cost: 0, type: 'discount', value: '20% off' } },
  { id: 'birthday', icon: PartyPopper, label: 'Birthday treat', blurb: 'A gift that lands exactly on their day.', badge: 'Delight',
    form: { name: 'Birthday treat', description: 'Happy birthday! Visit this week to claim your gift.', points_cost: 0, stamp_cost: 0, type: 'free_item', value: 'Free dessert' } },
  { id: 'winback', icon: RotateCcw, label: 'Win-back: 2x points', blurb: 'Double points to bring back lapsed regulars.', badge: 'Retention',
    form: { name: '2x points this week', description: 'Earn double points on every visit this week.', points_cost: 0, stamp_cost: 0, type: 'cashback', value: '2x points' } },
  { id: 'free-upgrade', icon: Crown, label: 'Free upgrade', blurb: 'Size, topping or add-on upgrade at zero cost.', badge: 'Low cost',
    form: { name: 'Free size upgrade', description: 'Get the next size up, on the house.', points_cost: 40, stamp_cost: 0, type: 'upgrade', value: 'Free size upgrade' } },
  { id: 'first-visit', icon: Star, label: 'First-visit welcome', blurb: 'Turn a first-timer into a second visit.', badge: 'New customers',
    form: { name: 'Welcome offer', description: 'Your welcome gift from us. See you soon!', points_cost: 25, stamp_cost: 0, type: 'discount', value: '10% off first order' } },
  { id: 'happy-hour', icon: Clock, label: 'Happy-hour special', blurb: 'Fill slow hours with a time-boxed reward.', badge: 'Off-peak',
    form: { name: 'Happy hour special', description: 'Redeem between 3 PM and 5 PM on weekdays.', points_cost: 60, stamp_cost: 0, type: 'discount', value: 'Buy 1 get 1, 3-5 PM' } },
  { id: 'anniversary', icon: Sparkles, label: 'Milestone thank-you', blurb: 'Reward regulars at 10, 25, 50 visits.', badge: 'Loyalty',
    form: { name: 'Milestone thank-you', description: 'Thanks for being a regular. This one is on us.', points_cost: 0, stamp_cost: 10, type: 'voucher', value: '₹500 voucher' } },
];

export function MerchantRewardsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Reward | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [form, setForm] = useState(emptyForm);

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
        .from('rewards')
        .select('*')
        .eq('merchant_id', (staffData as any).merchant_id)
        .order('created_at', { ascending: false });
      setRewards((data as Reward[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (r: Reward) => { setEditing(r); setForm({ name: r.name, description: r.description || '', points_cost: r.points_cost, stamp_cost: r.stamp_cost, type: r.type, value: r.value || '', min_tier: r.min_tier, quantity: r.quantity, is_active: r.is_active }); setShowModal(true); };
  const openTemplate = (t: OfferTemplate) => {
    setEditing(null);
    setForm({ ...emptyForm, ...t.form } as RewardForm);
    setShowTemplates(false);
    setShowModal(true);
  };

  const save = async () => {
    if (!merchantId) return;
    if (editing) {
      await supabase.from('rewards').update(form).eq('id', editing.id);
    } else {
      await supabase.from('rewards').insert({ ...form, merchant_id: merchantId });
    }
    setShowModal(false);
    const { data } = await supabase.from('rewards').select('*').eq('merchant_id', merchantId).order('created_at', { ascending: false });
    setRewards((data as Reward[]) || []);
  };

  const remove = async (id: string) => {
    await supabase.from('rewards').delete().eq('id', id);
    setRewards(rewards.filter(r => r.id !== id));
  };

  return (
    <DashboardLayout activePage="rewards">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Rewards</h1>
            <p className="text-sm text-navy-400 mt-1">{rewards.length} rewards configured</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowTemplates(true)}><Sparkles className="w-4 h-4" /> Templates</Button>
            <Button onClick={openCreate}><Plus className="w-4 h-4" /> Add reward</Button>
          </div>
        </div>
        {loading ? (
          <Spinner className="py-20" />
        ) : rewards.length === 0 ? (
          <EmptyState
            icon={<Gift className="w-8 h-8" />}
            title="No rewards yet"
            description="Start from a proven offer template or build your own from scratch."
            action={
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setShowTemplates(true)}><Sparkles className="w-4 h-4" /> Browse templates</Button>
                <Button onClick={openCreate}><Plus className="w-4 h-4" /> Create from scratch</Button>
              </div>
            }
          />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rewards.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center">
                    <Gift className="w-5 h-5 text-mint-600" />
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-navy-50"><Edit className="w-4 h-4 text-navy-400" /></button>
                    <button onClick={() => remove(r.id)} className="p-1.5 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-400" /></button>
                  </div>
                </div>
                <h3 className="mt-3 font-bold text-navy-800">{r.name}</h3>
                {r.description && <p className="mt-1 text-xs text-navy-400">{r.description}</p>}
                <div className="mt-3 flex items-center justify-between">
                  <span className="badge-mint badge">{r.points_cost} points</span>
                  <span className="text-xs text-navy-400 capitalize">{r.type.replace(/_/g, ' ')}</span>
                </div>
                {!r.is_active && <span className="badge-red badge mt-2">Inactive</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showTemplates} onClose={() => setShowTemplates(false)} title="Offer templates" size="lg">
        <p className="text-sm text-navy-400 -mt-1 mb-4">Pick a proven offer, then customise every detail in the next step.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          {OFFER_TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => openTemplate(t)}
              className="text-left rounded-xl border border-navy-100 p-4 hover:border-mint-400 hover:bg-mint-50/50 transition-colors group">
              <div className="flex items-start justify-between">
                <div className="w-9 h-9 rounded-lg bg-mint-100 flex items-center justify-center">
                  <t.icon className="w-5 h-5 text-mint-600" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wide text-navy-400 bg-navy-50 rounded-full px-2 py-0.5">{t.badge}</span>
              </div>
              <p className="mt-3 font-semibold text-sm text-navy-800">{t.label}</p>
              <p className="mt-1 text-xs text-navy-400">{t.blurb}</p>
            </button>
          ))}
        </div>
      </Modal>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit reward' : 'New reward'} size="lg">
        <div className="space-y-4">
          <Input label="Reward name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Free coffee" />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Points cost" type="number" value={form.points_cost} onChange={(e) => setForm({ ...form, points_cost: parseInt(e.target.value) || 0 })} />
            <Input label="Stamp cost" type="number" value={form.stamp_cost} onChange={(e) => setForm({ ...form, stamp_cost: parseInt(e.target.value) || 0 })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>
              <option value="discount">Discount</option>
              <option value="free_item">Free item</option>
              <option value="cashback">Cashback</option>
              <option value="voucher">Voucher</option>
              <option value="experience">Experience</option>
              <option value="upgrade">Upgrade</option>
            </Select>
            <Input label="Value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="20% off / ₹100 / Free size upgrade" />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-navy-50 p-3">
            <span className="text-sm font-medium text-navy-700">Active</span>
            <button onClick={() => setForm({ ...form, is_active: !form.is_active })} className={`relative w-11 h-6 rounded-full transition-colors ${form.is_active ? 'bg-mint-400' : 'bg-navy-200'}`}>
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.is_active ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </div>
          <Button className="w-full" onClick={save} disabled={!form.name}>
            {editing ? 'Save changes' : 'Create reward'}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
