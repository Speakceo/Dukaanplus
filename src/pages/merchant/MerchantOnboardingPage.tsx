import { useState } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ArrowRight, Check, Store } from 'lucide-react';

const industries = [
  'restaurant', 'cafe', 'hotel', 'qsr', 'salon', 'spa', 'gym', 'supermarket',
  'grocery', 'retail', 'fashion', 'jewellery', 'electronics', 'petrol_pump',
  'car_wash', 'clinic', 'pharmacy', 'education', 'travel', 'automotive',
  'pet_shop', 'ecommerce', 'real_estate', 'professional_services',
];

const brandColors = ['#65D6B0', '#F7C948', '#8B5CF6', '#34557A', '#EAB308', '#27866B'];

export function MerchantOnboardingPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    industry: 'cafe',
    brand_color: '#65D6B0',
    email: profile?.email || '',
    phone: '',
  });

  const [program, setProgram] = useState({
    type: 'points' as 'points' | 'stamps' | 'visit' | 'tiered' | 'hybrid',
    points_per_rupee: 1,
    points_label: 'points',
    stamp_goal: 10,
    stamp_reward: 'Free coffee',
  });

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

  const handleNameChange = (v: string) => {
    setForm({ ...form, name: v, slug: slugify(v) });
  };

  const handleCreate = async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    try {
      const { data, error: rpcError } = await supabase.rpc('create_merchant_shop', {
        p_name: form.name,
        p_slug: form.slug,
        p_tagline: form.tagline || null,
        p_description: form.description || null,
        p_industry: form.industry,
        p_brand_color: form.brand_color,
        p_email: form.email || profile.email,
        p_phone: form.phone || null,
        p_program_type: program.type,
        p_points_per_rupee: program.points_per_rupee,
        p_points_label: program.points_label,
        p_stamp_goal: program.stamp_goal,
        p_stamp_reward: program.stamp_reward,
      });
      if (rpcError) {
        const msg = rpcError.message || '';
        if (/could not find the function|schema cache/i.test(msg)) {
          throw new Error('Shop create is not enabled on this project yet. Apply the latest database migration, then try again.');
        }
        throw new Error(msg);
      }
      if (!data) throw new Error('Could not create the shop');
      navigate('/app/merchant/qr');
    } catch (err: any) {
      setError(err.message || 'Failed to create business');
      setLoading(false);
    }
  };

  const steps = ['Business details', 'Programme setup', 'Review & create'];

  return (
    <DashboardLayout activePage="dashboard">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8 text-mint-600" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-800">Create your business</h1>
          <p className="mt-1 text-sm text-navy-400">Set up your loyalty programme in 3 quick steps</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((label, i) => (
            <div key={label} className="flex items-center flex-1 last:flex-none">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step > i + 1 ? 'bg-mint-400 text-navy-800' : step === i + 1 ? 'bg-navy-800 text-white' : 'bg-navy-100 text-navy-400'}`}>
                {step > i + 1 ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`ml-2 text-xs font-medium hidden sm:block ${step >= i + 1 ? 'text-navy-700' : 'text-navy-400'}`}>{label}</span>
              {i < 2 && <div className={`flex-1 h-px mx-3 ${step > i + 1 ? 'bg-mint-400' : 'bg-navy-100'}`} />}
            </div>
          ))}
        </div>

        <div className="card p-6">
          {step === 1 && (
            <div className="space-y-4">
              <Input label="Business name" required value={form.name} onChange={(e) => handleNameChange(e.target.value)} placeholder="Brew & Co" />
              <Input label="URL slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} hint="dukaanplus.in/join/" />
              <Input label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Artisanal coffee, freshly brewed" />
              <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell customers about your business..." />
              <div className="grid grid-cols-2 gap-4">
                <Select label="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                  {industries.map((ind) => <option key={ind} value={ind}>{ind.replace(/_/g, ' ')}</option>)}
                </Select>
                <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91..." />
              </div>
              <div>
                <label className="label">Brand colour</label>
                <div className="flex gap-2">
                  {brandColors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm({ ...form, brand_color: c })}
                      className={`w-10 h-10 rounded-xl transition-all ${form.brand_color === c ? 'ring-2 ring-navy-400 ring-offset-2 scale-110' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <Button className="w-full" onClick={() => setStep(2)} disabled={!form.name || !form.slug}>Continue <ArrowRight className="w-4 h-4" /></Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="label">Loyalty programme type</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'points', label: 'Points per rupee', desc: 'Earn 1 point per ₹1 spent' },
                    { val: 'stamps', label: 'Stamp card', desc: 'Buy 9, get 10th free' },
                    { val: 'visit', label: 'Visit-based', desc: 'Visit X times for a reward' },
                    { val: 'tiered', label: 'Tiered membership', desc: 'Silver, Gold, Platinum tiers' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setProgram({ ...program, type: opt.val as any })}
                      className={`rounded-xl border p-3 text-left transition-all ${program.type === opt.val ? 'border-mint-400 bg-mint-50 ring-2 ring-mint-400/20' : 'border-navy-200 hover:border-navy-300'}`}
                    >
                      <p className="text-sm font-semibold text-navy-800">{opt.label}</p>
                      <p className="text-xs text-navy-400">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
              {(program.type === 'points' || program.type === 'hybrid') && (
                <>
                  <Input label="Points per rupee" type="number" value={program.points_per_rupee} onChange={(e) => setProgram({ ...program, points_per_rupee: parseFloat(e.target.value) || 0 })} />
                  <Input label="Points label" value={program.points_label} onChange={(e) => setProgram({ ...program, points_label: e.target.value })} placeholder="points, coins, stars..." />
                </>
              )}
              {(program.type === 'stamps' || program.type === 'hybrid') && (
                <>
                  <Input label="Stamp goal" type="number" value={program.stamp_goal} onChange={(e) => setProgram({ ...program, stamp_goal: parseInt(e.target.value) || 10 })} />
                  <Input label="Stamp reward" value={program.stamp_reward} onChange={(e) => setProgram({ ...program, stamp_reward: e.target.value })} placeholder="Free coffee" />
                </>
              )}
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>Continue <ArrowRight className="w-4 h-4" /></Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl bg-navy-50 p-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-navy-400">Business name</span><span className="font-semibold text-navy-800">{form.name}</span></div>
                <div className="flex justify-between text-sm"><span className="text-navy-400">Industry</span><span className="font-semibold text-navy-800 capitalize">{form.industry.replace(/_/g, ' ')}</span></div>
                <div className="flex justify-between text-sm"><span className="text-navy-400">Programme type</span><span className="font-semibold text-navy-800 capitalize">{program.type}</span></div>
                {program.type === 'points' && <div className="flex justify-between text-sm"><span className="text-navy-400">Earning rate</span><span className="font-semibold text-navy-800">{program.points_per_rupee} {program.points_label}/₹1</span></div>}
                {program.type === 'stamps' && <div className="flex justify-between text-sm"><span className="text-navy-400">Stamp card</span><span className="font-semibold text-navy-800">{program.stamp_goal} stamps → {program.stamp_reward}</span></div>}
                <div className="flex justify-between text-sm"><span className="text-navy-400">Plan</span><span className="font-semibold text-navy-800">Starter (3-day trial)</span></div>
              </div>
              {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
                <Button className="flex-1" loading={loading} onClick={handleCreate}>Create my business <Check className="w-4 h-4" /></Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
