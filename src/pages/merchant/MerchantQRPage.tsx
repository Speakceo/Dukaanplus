import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { QRCode, qrDataUrl } from '@/components/ui/QRCode';
import { Spinner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Download, Store, QrCode, ScanLine } from 'lucide-react';
import { useHashRoute } from '@/lib/router';
import { merchantJoinUrl } from '@/lib/join';
import type { Merchant, Branch } from '@/lib/types';

export function MerchantQRPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);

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
        const { data: branchData } = await supabase
          .from('branches')
          .select('*')
          .eq('merchant_id', m.id);
        setBranches((branchData as Branch[]) || []);
      }
      setLoading(false);
    })();
  }, [profile]);

  if (loading) return <DashboardLayout activePage="qr"><Spinner className="py-20" /></DashboardLayout>;
  if (!merchant) {
    return (
      <DashboardLayout activePage="qr">
        <div className="card p-8 text-center space-y-4">
          <p className="text-navy-400">Create your shop first — then this QR goes on the counter.</p>
          <Button onClick={() => navigate('/app/merchant/onboarding')}>Set up the shop</Button>
        </div>
      </DashboardLayout>
    );
  }

  const joinUrl = merchantJoinUrl(merchant.id);
  const qrValue = joinUrl;

  const downloadQr = async () => {
    const dataUrl = await qrDataUrl(qrValue, 800);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${merchant.slug}-join-qr.png`;
    a.click();
  };

  return (
    <DashboardLayout activePage="qr">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">QR codes</h1>
          <p className="text-sm text-navy-400 mt-1">This code lets a customer join. It does not give points — you stamp the bill at the till.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Main QR */}
          <div className="card p-6 text-center">
            <h2 className="font-bold text-navy-800 mb-1">Main join QR</h2>
            <p className="text-xs text-navy-400 mb-4">Customers scan this to join your loyalty programme</p>
            <div className="flex justify-center mb-4">
              <QRCode value={qrValue} size={200} />
            </div>
            <p className="text-sm font-mono text-navy-600 break-all bg-navy-50 rounded-lg py-2 px-3">{joinUrl}</p>
            <Button variant="secondary" className="mt-4 w-full" onClick={downloadQr}>
              <Download className="w-4 h-4" /> Download QR
            </Button>
          </div>

          {/* Branch QRs */}
          <div className="card p-6">
            <h2 className="font-bold text-navy-800 mb-1">Branch QR codes</h2>
            <p className="text-xs text-navy-400 mb-4">Separate QR for each branch location</p>
            {branches.length === 0 ? (
              <p className="text-sm text-navy-400 py-8 text-center">No branches yet. Add branches in the Branches page.</p>
            ) : (
              <div className="space-y-3">
                {branches.map((b) => (
                  <div key={b.id} className="flex items-center gap-3 rounded-xl border border-navy-100 p-3">
                    <div className="w-10 h-10 rounded-lg bg-navy-50 flex items-center justify-center">
                      <Store className="w-5 h-5 text-navy-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-navy-800">{b.name}</p>
                      <p className="text-xs text-navy-400">{b.city || 'No location set'}</p>
                    </div>
                    <button className="p-2 rounded-lg hover:bg-navy-50">
                      <QrCode className="w-4 h-4 text-navy-400" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scanning interface */}
        <div className="card p-6">
          <h2 className="font-bold text-navy-800 mb-1">Scan customer QR</h2>
          <p className="text-xs text-navy-400 mb-4">Scan a customer's QR code to award points on their purchase</p>
          <Button onClick={() => navigate('/app/merchant/counter')}>
            <ScanLine className="w-4 h-4" /> Open the counter scanner
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
