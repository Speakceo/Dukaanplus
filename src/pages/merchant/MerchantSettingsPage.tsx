import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Feedback';
import { Save, Check, Star, Apple, Smartphone, MessageSquare, CreditCard, Shield } from 'lucide-react';
import type { Merchant } from '@/lib/types';

export function MerchantSettingsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [form, setForm] = useState({ name: '', tagline: '', description: '', email: '', phone: '', website: '', brand_color: '#65D6B0', review_url: '', review_link_disabled: false, feedback_reward_stamps: 1 });

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchants(*)')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (staffData) {
        const m = (staffData as any).merchants as Merchant;
        setMerchant(m);
        setForm({
          name: m.name, tagline: m.tagline || '', description: m.description || '',
          email: m.email || '', phone: m.phone || '', website: m.website || '',
          brand_color: m.brand_color,
          review_url: (m as any).review_url || '',
          review_link_disabled: (m as any).review_link_disabled || false,
          feedback_reward_stamps: (m as any).feedback_reward_stamps ?? 1,
        });
      }
      setLoading(false);
    })();
  }, [profile]);

  const save = async () => {
    if (!merchant) return;
    setSaving(true);
    await supabase.from('merchants').update({
      name: form.name, tagline: form.tagline, description: form.description,
      email: form.email, phone: form.phone, website: form.website, brand_color: form.brand_color,
      review_url: form.review_url.trim() || null,
      review_link_disabled: form.review_link_disabled,
      feedback_reward_stamps: form.feedback_reward_stamps,
      updated_at: new Date().toISOString(),
    }).eq('id', merchant.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <DashboardLayout activePage="settings"><Spinner className="py-20" /></DashboardLayout>;

  return (
    <DashboardLayout activePage="settings">
      <div className="max-w-2xl space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Settings</h1>
          <p className="text-sm text-navy-400 mt-1">Manage your business profile and integrations</p>
        </div>

        {/* Business profile */}
        <div className="card p-6 space-y-4">
          <h2 className="font-bold text-navy-800">Business profile</h2>
          <Input label="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <Input label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          <div>
            <label className="label">Brand colour</label>
            <div className="flex gap-2">
              {['#65D6B0', '#F7C948', '#8B5CF6', '#34557A', '#EAB308', '#27866B'].map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, brand_color: c })}
                  className={`w-9 h-9 rounded-lg transition-all ${form.brand_color === c ? 'ring-2 ring-navy-400 ring-offset-2 scale-110' : ''}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <Button onClick={save} loading={saving}>
            {saved ? <><Check className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save changes</>}
          </Button>
        </div>

        {/* Google reviews & feedback */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500" />
            <h2 className="font-bold text-navy-800">Google reviews &amp; feedback</h2>
          </div>
          <p className="text-sm text-navy-400">
            Customers rate their visit right from their DUKAAN+ card. Happy customers are sent straight to
            your Google review page; unhappy ones leave private feedback only you can see — so problems
            reach you before they reach Google.
          </p>
          <Input
            label="Google review page link"
            placeholder="https://search.google.com/local/writereview?placeid=..."
            value={form.review_url}
            onChange={(e) => setForm({ ...form, review_url: e.target.value })}
          />
          <p className="text-xs text-navy-400 -mt-2">
            In Google, search your business &rarr; click your listing &rarr; &ldquo;Ask for reviews&rdquo; and copy the link shown there.
          </p>
          <div className="flex items-center justify-between rounded-xl bg-navy-50 p-3">
            <div>
              <p className="text-sm font-medium text-navy-700">Ask customers to rate their visit</p>
              <p className="text-xs text-navy-400">Shows the rating prompt on their card after visits.</p>
            </div>
            <button
              onClick={() => setForm({ ...form, review_link_disabled: !form.review_link_disabled })}
              disabled={!form.review_url.trim()}
              className={`relative w-11 h-6 rounded-full transition-colors disabled:opacity-40 ${form.review_link_disabled ? 'bg-navy-200' : 'bg-mint-400'}`}>
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.review_link_disabled ? 'translate-x-0.5' : 'translate-x-5'}`} />
            </button>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-navy-50 p-3">
            <div>
              <p className="text-sm font-medium text-navy-700">Thank customers who leave feedback</p>
              <p className="text-xs text-navy-400">Automatically adds stamps to their loyalty card as a thank-you.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setForm({ ...form, feedback_reward_stamps: Math.max(0, form.feedback_reward_stamps - 1) })}
                className="w-7 h-7 rounded-lg bg-white border border-navy-100 text-navy-600 font-bold">−</button>
              <span className="w-8 text-center text-sm font-bold text-navy-800">{form.feedback_reward_stamps}</span>
              <button
                onClick={() => setForm({ ...form, feedback_reward_stamps: Math.min(5, form.feedback_reward_stamps + 1) })}
                className="w-7 h-7 rounded-lg bg-white border border-navy-100 text-navy-600 font-bold">+</button>
            </div>
          </div>
          <p className="text-xs text-navy-400">
            {form.feedback_reward_stamps === 0
              ? 'No thank-you stamp is given for feedback.'
              : `Customers get ${form.feedback_reward_stamps} stamp${form.feedback_reward_stamps > 1 ? 's' : ''} for submitting feedback.`}
          </p>
        </div>

        {/* Integrations */}
        <div className="card p-6">
          <h2 className="font-bold text-navy-800 mb-4">Integrations</h2>
          <div className="space-y-3">
            {[
              { icon: Apple, name: 'Apple Wallet', status: 'not_configured', desc: 'Generate .pkpass files. Requires PassKit certificate, identifier and Apple Developer account.' },
              { icon: Smartphone, name: 'Google Wallet', status: 'not_configured', desc: 'Generate Save to Google Wallet passes. Requires Google Cloud service account and issuer approval.' },
              { icon: MessageSquare, name: 'WhatsApp Business API', status: 'not_configured', desc: 'Send campaigns via WhatsApp. Requires Meta Business account and phone number approval.' },
              { icon: CreditCard, name: 'Razorpay', status: 'not_configured', desc: 'Accept subscription payments. Requires Razorpay account and API keys.' },
            ].map((int) => (
              <div key={int.name} className="flex items-center gap-3 rounded-xl border border-navy-100 p-4">
                <div className="w-10 h-10 rounded-lg bg-navy-50 flex items-center justify-center">
                  <int.icon className="w-5 h-5 text-navy-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-navy-800">{int.name}</p>
                  <p className="text-xs text-navy-400">{int.desc}</p>
                </div>
                <Button size="sm" variant="secondary">Configure</Button>
              </div>
            ))}
          </div>
        </div>

        {/* Security */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-5 h-5 text-navy-600" />
            <h2 className="font-bold text-navy-800">Security</h2>
          </div>
          <div className="space-y-2 text-sm text-navy-500">
            <div className="flex items-center justify-between py-2">
              <span>Audit trail</span>
              <span className="badge-mint badge">Enabled</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Row-level security</span>
              <span className="badge-mint badge">Active</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Idempotent transactions</span>
              <span className="badge-mint badge">Active</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Tenant isolation</span>
              <span className="badge-mint badge">Enforced</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
