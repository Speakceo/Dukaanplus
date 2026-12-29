import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Plus, Store, Edit, MapPin } from 'lucide-react';
import type { Branch } from '@/lib/types';

export function MerchantBranchesPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [form, setForm] = useState({ name: '', address: '', city: '', state: '', latitude: '', longitude: '', phone: '' });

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

      const { data } = await supabase.from('branches').select('*').eq('merchant_id', (staffData as any).merchant_id).order('created_at', { ascending: false });
      setBranches((data as Branch[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const save = async () => {
    if (!merchantId) return;
    if (editing) {
      await supabase.from('branches').update({
        name: form.name, address: form.address, city: form.city, state: form.state,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
        phone: form.phone,
      }).eq('id', editing.id);
    } else {
      await supabase.from('branches').insert({
        merchant_id: merchantId, name: form.name, address: form.address, city: form.city, state: form.state,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
        phone: form.phone,
      });
    }
    setShowModal(false);
    setEditing(null);
    setForm({ name: '', address: '', city: '', state: '', latitude: '', longitude: '', phone: '' });
    const { data } = await supabase.from('branches').select('*').eq('merchant_id', merchantId).order('created_at', { ascending: false });
    setBranches((data as Branch[]) || []);
  };

  const openEdit = (b: Branch) => {
    setEditing(b);
    setForm({ name: b.name, address: b.address || '', city: b.city || '', state: b.state || '', latitude: b.latitude?.toString() || '', longitude: b.longitude?.toString() || '', phone: b.phone || '' });
    setShowModal(true);
  };

  return (
    <DashboardLayout activePage="branches">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-800">Branches</h1>
            <p className="text-sm text-navy-400 mt-1">{branches.length} branches</p>
          </div>
          <Button onClick={() => { setEditing(null); setForm({ name: '', address: '', city: '', state: '', latitude: '', longitude: '', phone: '' }); setShowModal(true); }}>
            <Plus className="w-4 h-4" /> Add branch
          </Button>
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : branches.length === 0 ? (
          <EmptyState icon={<Store className="w-8 h-8" />} title="No branches yet" description="Add branches to manage multiple locations." />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {branches.map((b) => (
              <div key={b.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center">
                      <Store className="w-5 h-5 text-navy-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-navy-800">{b.name}</h3>
                      <p className="text-xs text-navy-400">{b.city || 'No location'}, {b.state || ''}</p>
                    </div>
                  </div>
                  <button onClick={() => openEdit(b)} className="p-1.5 rounded-lg hover:bg-navy-50"><Edit className="w-4 h-4 text-navy-400" /></button>
                </div>
                {b.address && <p className="mt-3 text-sm text-navy-500">{b.address}</p>}
                <div className="mt-3 flex items-center gap-3 text-xs text-navy-400">
                  {b.phone && <span>{b.phone}</span>}
                  {b.latitude && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {b.latitude.toFixed(4)}, {b.longitude?.toFixed(4)}</span>}
                  <span className={`badge ${b.is_active ? 'badge-mint' : 'badge-navy'}`}>{b.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit branch' : 'New branch'}>
        <div className="space-y-4">
          <Input label="Branch name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Indiranagar" />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="100 Feet Road, Indiranagar" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Bengaluru" />
            <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Karnataka" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Latitude" type="number" step="0.0001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="12.9716" />
            <Input label="Longitude" type="number" step="0.0001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="77.5946" />
          </div>
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91..." />
          <Button className="w-full" onClick={save} disabled={!form.name}>{editing ? 'Save changes' : 'Create branch'}</Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
