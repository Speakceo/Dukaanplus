import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Plus, MapPin, Trash2, Play, Circle } from 'lucide-react';
import type { Geofence, Branch } from '@/lib/types';

export function MerchantGeofencingPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '', branch_id: '', latitude: '', longitude: '', radius_m: 500, message: '',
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
      const mId = (staffData as any).merchant_id;
      setMerchantId(mId);

      const [{ data: gfData }, { data: branchData }] = await Promise.all([
        supabase.from('geofences').select('*').eq('merchant_id', mId).order('created_at', { ascending: false }),
        supabase.from('branches').select('*').eq('merchant_id', mId),
      ]);
      setGeofences((gfData as Geofence[]) || []);
      setBranches((branchData as Branch[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const create = async () => {
    if (!merchantId) return;
    await supabase.from('geofences').insert({
      merchant_id: merchantId,
      branch_id: form.branch_id || null,
      name: form.name,
      latitude: parseFloat(form.latitude) || 12.9716,
      longitude: parseFloat(form.longitude) || 77.5946,
      radius_m: form.radius_m,
      message: form.message,
      is_active: true,
    });
    setShowModal(false);
    setForm({ name: '', branch_id: '', latitude: '', longitude: '', radius_m: 500, message: '' });
    const { data } = await supabase.from('geofences').select('*').eq('merchant_id', merchantId).order('created_at', { ascending: false });
    setGeofences((data as Geofence[]) || []);
  };

  const simulate = async (gf: Geofence) => {
    if (!profile) return;
    await supabase.from('geofence_events').insert({
      geofence_id: gf.id,
      user_id: profile.id,
      merchant_id: gf.merchant_id,
      event_type: 'enter',
      simulated: true,
    });
  };

  const remove = async (id: string) => {
    await supabase.from('geofences').delete().eq('id', id);
    setGeofences(geofences.filter(g => g.id !== id));
  };

  return (
    <DashboardLayout activePage="geofencing">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Geofencing</h1>
            <p className="text-sm text-navy-400 mt-1">DUKAAN+ Nearby — location-based offers</p>
          </div>
          <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> New geofence</Button>
        </div>

        <div className="rounded-xl bg-violet-50 border border-violet-100 p-4 text-sm text-violet-700">
          <p className="font-semibold">How geofencing works on DUKAAN+</p>
          <p className="mt-1 text-xs">Customers must opt in to location services. When they enter a geofence radius, they can receive a notification with your offer. We respect denied permissions and provide manual nearby discovery. Continuous background tracking is not supported through wallet passes.</p>
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : geofences.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-8 h-8" />}
            title="No geofences yet"
            description="Create circular geofences around your branches to send location-based offers."
            action={<Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4" /> Create geofence</Button>}
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {geofences.map((gf) => (
              <div key={gf.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-navy-800">{gf.name}</h3>
                      <p className="text-xs text-navy-400">{gf.latitude.toFixed(4)}, {gf.longitude.toFixed(4)}</p>
                    </div>
                  </div>
                  <button onClick={() => remove(gf.id)} className="p-1.5 rounded-lg hover:bg-red-50">
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-navy-400">
                  <span>Radius: {gf.radius_m}m</span>
                  {gf.message && <span className="truncate">· "{gf.message}"</span>}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className={`badge ${gf.is_active ? 'badge-mint' : 'badge-navy'}`}>
                    <Circle className="w-2.5 h-2.5" /> {gf.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => simulate(gf)}>
                    <Play className="w-3.5 h-3.5" /> Simulate entry
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New geofence">
        <div className="space-y-4">
          <Input label="Geofence name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Indiranagar branch" />
          <Select label="Branch (optional)" value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
            <option value="">No specific branch</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Latitude" type="number" step="0.0001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="12.9716" />
            <Input label="Longitude" type="number" step="0.0001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="77.5946" />
          </div>
          <Input label="Radius (metres)" type="number" value={form.radius_m} onChange={(e) => setForm({ ...form, radius_m: parseInt(e.target.value) || 500 })} />
          <Input label="Offer message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="You're nearby! Come in for 20% off." />
          <Button className="w-full" onClick={create} disabled={!form.name}>Create geofence</Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
