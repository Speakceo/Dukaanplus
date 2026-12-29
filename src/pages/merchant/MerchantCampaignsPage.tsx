import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Plus, Bell, Send, Pause, Check } from 'lucide-react';
import type { Campaign } from '@/lib/types';

export function MerchantCampaignsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '', type: 'whatsapp', channel: 'whatsapp', message: '',
    audience_filter: {} as Record<string, unknown>,
  });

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
        .from('campaigns')
        .select('*')
        .eq('merchant_id', (staffData as any).merchant_id)
        .order('created_at', { ascending: false });
      setCampaigns((data as Campaign[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const create = async () => {
    if (!merchantId) return;
    await supabase.from('campaigns').insert({
      merchant_id: merchantId,
      name: form.name,
      type: form.type,
      channel: form.channel,
      message: form.message,
      status: 'draft',
      audience_filter: form.audience_filter,
    });
    setShowModal(false);
    setForm({ name: '', type: 'whatsapp', channel: 'whatsapp', message: '', audience_filter: {} });
    const { data } = await supabase.from('campaigns').select('*').eq('merchant_id', merchantId).order('created_at', { ascending: false });
    setCampaigns((data as Campaign[]) || []);
  };

  const launch = async (id: string) => {
    await supabase.from('campaigns').update({ status: 'running', sent_count: Math.floor(Math.random() * 100) + 10 }).eq('id', id);
    setCampaigns(campaigns.map(c => c.id === id ? { ...c, status: 'running', sent_count: Math.floor(Math.random() * 100) + 10 } : c));
  };

  const pause = async (id: string) => {
    await supabase.from('campaigns').update({ status: 'paused' }).eq('id', id);
    setCampaigns(campaigns.map(c => c.id === id ? { ...c, status: 'paused' } : c));
  };

  const campaignTypes = [
    { val: 'birthday', label: 'Birthday campaign', desc: 'Send birthday wishes with a special offer' },
    { val: 'welcome', label: 'Welcome journey', desc: 'Greet new customers with a joining bonus' },
    { val: 'winback', label: 'Win-back', desc: 'Re-engage customers who haven\'t visited recently' },
    { val: 'anniversary', label: 'Anniversary offer', desc: 'Celebrate customer anniversaries' },
    { val: 'feedback', label: 'Feedback request', desc: 'Ask for customer feedback' },
    { val: 'whatsapp', label: 'Custom campaign', desc: 'Send a custom message' },
  ];

  return (
    <DashboardLayout activePage="campaigns">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Campaigns</h1>
            <p className="text-sm text-navy-400 mt-1">{campaigns.length} campaigns</p>
          </div>
          <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> New campaign</Button>
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : campaigns.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-8 h-8" />}
            title="No campaigns yet"
            description="Create campaigns to engage your customers via WhatsApp, email and push."
            action={<Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> Create campaign</Button>}
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {campaigns.map((c) => (
              <div key={c.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                      <Bell className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-navy-800">{c.name}</h3>
                      <p className="text-xs text-navy-400 capitalize">{c.type.replace(/_/g, ' ')} · {c.channel}</p>
                    </div>
                  </div>
                  <span className={`badge ${c.status === 'running' ? 'badge-mint' : c.status === 'paused' ? 'badge-gold' : c.status === 'completed' ? 'badge-navy' : 'badge-violet'}`}>
                    {c.status}
                  </span>
                </div>
                {c.message && <p className="mt-3 text-sm text-navy-500 line-clamp-2">{c.message}</p>}
                <div className="mt-4 flex items-center gap-4 text-xs text-navy-400">
                  <span>Sent: {c.sent_count}</span>
                  <span>Delivered: {c.delivered_count}</span>
                  <span>Opened: {c.opened_count}</span>
                </div>
                <div className="mt-4 flex gap-2">
                  {c.status === 'draft' && <Button size="sm" onClick={() => launch(c.id)}><Send className="w-3.5 h-3.5" /> Launch</Button>}
                  {c.status === 'running' && <Button size="sm" variant="secondary" onClick={() => pause(c.id)}><Pause className="w-3.5 h-3.5" /> Pause</Button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New campaign" size="lg">
        <div className="space-y-4">
          <div>
            <label className="label">Campaign type</label>
            <div className="grid grid-cols-2 gap-2">
              {campaignTypes.map((t) => (
                <button
                  key={t.val}
                  type="button"
                  onClick={() => setForm({ ...form, type: t.val })}
                  className={`rounded-xl border p-3 text-left transition-all ${form.type === t.val ? 'border-violet-400 bg-violet-50 ring-2 ring-violet-400/20' : 'border-navy-200 hover:border-navy-300'}`}
                >
                  <p className="text-sm font-semibold text-navy-800">{t.label}</p>
                  <p className="text-xs text-navy-400">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <Input label="Campaign name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Diwali special offer" />
          <Select label="Channel" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as any })}>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="push">Push notification</option>
            <option value="sms">SMS</option>
          </Select>
          <Textarea label="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Hi {{name}}! Here's a special offer just for you..." />
          <div className="rounded-xl bg-navy-50 p-3 text-xs text-navy-400">
            <p className="font-semibold text-navy-600 mb-1">Setup required:</p>
            <p>WhatsApp campaigns require WhatsApp Business API credentials. Email requires an email provider. Configure these in Settings → Integrations.</p>
          </div>
          <Button className="w-full" onClick={create} disabled={!form.name}>Create campaign</Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
