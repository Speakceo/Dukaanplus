import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Feedback';
import { Gift, Save, Check } from 'lucide-react';
import type { LoyaltyProgram } from '@/lib/types';

export function MerchantLoyaltyPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [program, setProgram] = useState<LoyaltyProgram | null>(null);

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
        .from('loyalty_programs')
        .select('*')
        .eq('merchant_id', (staffData as any).merchant_id)
        .maybeSingle();
      setProgram(data as LoyaltyProgram | null);
      setLoading(false);
    })();
  }, [profile]);

  const save = async () => {
    if (!program) return;
    setSaving(true);
    await supabase.from('loyalty_programs').update({
      type: program.type,
      points_per_rupee: program.points_per_rupee,
      points_label: program.points_label,
      stamp_goal: program.stamp_goal,
      stamp_reward: program.stamp_reward,
      is_active: program.is_active,
      updated_at: new Date().toISOString(),
    }).eq('id', program.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <DashboardLayout activePage="loyalty"><Spinner className="py-20" /></DashboardLayout>;
  if (!program) return <DashboardLayout activePage="loyalty"><div className="card p-8 text-center text-navy-400">No loyalty programme found. Create a business first.</div></DashboardLayout>;

  return (
    <DashboardLayout activePage="loyalty">
      <div className="max-w-2xl space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Loyalty programme</h1>
          <p className="text-sm text-navy-400 mt-1">Configure how customers earn and redeem rewards</p>
        </div>

        <div className="card p-6 space-y-4">
          <Input label="Programme name" value={program.name} onChange={(e) => setProgram({ ...program, name: e.target.value })} />
          <Select label="Programme type" value={program.type} onChange={(e) => setProgram({ ...program, type: e.target.value as any })}>
            <option value="points">Points per rupee</option>
            <option value="stamps">Stamp card</option>
            <option value="visit">Visit-based</option>
            <option value="tiered">Tiered membership</option>
            <option value="hybrid">Hybrid (points + stamps)</option>
          </Select>

          {(program.type === 'points' || program.type === 'hybrid') && (
            <div className="grid grid-cols-2 gap-4">
              <Input label="Points per rupee" type="number" step="0.5" value={program.points_per_rupee} onChange={(e) => setProgram({ ...program, points_per_rupee: parseFloat(e.target.value) || 0 })} />
              <Input label="Points label" value={program.points_label || ''} onChange={(e) => setProgram({ ...program, points_label: e.target.value })} />
            </div>
          )}

          {(program.type === 'stamps' || program.type === 'hybrid') && (
            <div className="grid grid-cols-2 gap-4">
              <Input label="Stamps needed for reward" type="number" value={program.stamp_goal} onChange={(e) => setProgram({ ...program, stamp_goal: parseInt(e.target.value) || 10 })} />
              <Input label="Reward when completed" value={program.stamp_reward || ''} onChange={(e) => setProgram({ ...program, stamp_reward: e.target.value })} />
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-navy-50 p-4">
            <div>
              <p className="text-sm font-semibold text-navy-700">Programme active</p>
              <p className="text-xs text-navy-400">When off, customers can't earn or redeem</p>
            </div>
            <button
              onClick={() => setProgram({ ...program, is_active: !program.is_active })}
              className={`relative w-11 h-6 rounded-full transition-colors ${program.is_active ? 'bg-mint-400' : 'bg-navy-200'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${program.is_active ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </div>

          <Button onClick={save} loading={saving} className="w-full">
            {saved ? <><Check className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save programme</>}
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
