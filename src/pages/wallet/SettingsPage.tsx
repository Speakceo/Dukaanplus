import { useState, useEffect } from 'react';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Bell, MapPin, MessageSquare, Mail, Smartphone, Shield, Download, Trash2, User, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useHashRoute } from '@/lib/router';
import type { ConsentRecord } from '@/lib/types';

export function SettingsPage() {
  const { user, profile, signOut } = useAuth();
  const { navigate } = useHashRoute();
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('consent_records').select('*').eq('user_id', user.id).then(({ data }) => {
      setConsents((data as ConsentRecord[]) || []);
    });
  }, [user]);

  const toggleConsent = async (channel: 'whatsapp' | 'email' | 'push' | 'sms' | 'location') => {
    if (!user) return;
    const existing = consents.find(c => c.channel === channel);
    if (existing) {
      if (existing.granted) {
        await supabase.from('consent_records').update({ granted: false, revoked_at: new Date().toISOString() }).eq('id', existing.id);
      } else {
        await supabase.from('consent_records').update({ granted: true, revoked_at: null }).eq('id', existing.id);
      }
      setConsents(consents.map(c => c.id === existing.id ? { ...c, granted: !c.granted } : c));
    } else {
      const { data } = await supabase.from('consent_records').insert({
        user_id: user.id,
        channel,
        granted: true,
      }).select().single();
      if (data) setConsents([...consents, data as ConsentRecord]);
    }
  };

  const isGranted = (channel: string) => consents.find(c => c.channel === channel)?.granted ?? false;

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const consentChannels = [
    { id: 'whatsapp' as const, label: 'WhatsApp messages', icon: MessageSquare, desc: 'Receive offers and updates via WhatsApp' },
    { id: 'email' as const, label: 'Email', icon: Mail, desc: 'Receive receipts and updates via email' },
    { id: 'push' as const, label: 'Push notifications', icon: Bell, desc: 'Get notified on your device' },
    { id: 'sms' as const, label: 'SMS', icon: Smartphone, desc: 'Receive text messages' },
    { id: 'location' as const, label: 'Location services', icon: MapPin, desc: 'Get nearby offers based on your location' },
  ];

  return (
    <WalletLayout activeTab="settings">
      <div className="p-4 space-y-6">
        <h1 className="text-2xl font-extrabold text-navy-800">Settings</h1>

        {/* Profile */}
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-mint-400 flex items-center justify-center font-bold text-navy-800 text-lg">
              {(fullName || profile?.email || 'U')[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-navy-800">{fullName || 'Your name'}</p>
              <p className="text-xs text-navy-400">{profile?.email}</p>
            </div>
          </div>
          <div className="space-y-3">
            <Input label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} icon={<User className="w-4 h-4" />} />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." icon={<Smartphone className="w-4 h-4" />} />
            <Button onClick={saveProfile} loading={saving} className="w-full">
              {saved ? 'Saved!' : 'Save changes'}
            </Button>
          </div>
        </div>

        {/* Privacy & consent */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Privacy & communication</h2>
          <div className="card divide-y divide-navy-50">
            {consentChannels.map((ch) => {
              const granted = isGranted(ch.id);
              return (
                <div key={ch.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${granted ? 'bg-mint-100' : 'bg-navy-100'}`}>
                      <ch.icon className={`w-4 h-4 ${granted ? 'text-mint-600' : 'text-navy-400'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-800">{ch.label}</p>
                      <p className="text-xs text-navy-400">{ch.desc}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleConsent(ch.id)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${granted ? 'bg-mint-400' : 'bg-navy-200'}`}
                  >
                    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${granted ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-navy-400">You can revoke consent at any time. We never sell or share your personal data.</p>
        </div>

        {/* Data rights */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Your data</h2>
          <div className="space-y-2.5">
            <button className="w-full card p-4 flex items-center gap-3 hover:shadow-navy-lg transition-shadow text-left">
              <div className="w-9 h-9 rounded-xl bg-navy-50 flex items-center justify-center">
                <Download className="w-4 h-4 text-navy-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-navy-800">Export my data</p>
                <p className="text-xs text-navy-400">Download all your DUKAAN+ data</p>
              </div>
            </button>
            <button className="w-full card p-4 flex items-center gap-3 hover:shadow-navy-lg transition-shadow text-left">
              <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-navy-800">Delete my account</p>
                <p className="text-xs text-navy-400">Permanently remove all your data</p>
              </div>
            </button>
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={() => { signOut(); navigate('/'); }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>

        <div className="flex items-center justify-center gap-2 text-xs text-navy-400 pt-2">
          <Shield className="w-3.5 h-3.5" />
          <span>DUKAAN+ is DPDP Act compliant</span>
        </div>
      </div>
    </WalletLayout>
  );
}
