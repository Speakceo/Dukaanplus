import { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import {
  ScanLine, Camera, CameraOff, RefreshCw, Keyboard, User as UserIcon,
  TrendingUp, Stamp, BadgeCheck, XCircle, ArrowRight, CheckCircle2, Search,
} from 'lucide-react';
import { isMissingRpc, parseCustomerScanPayload, parseLiveScanNonce } from '@/lib/join';
import { useHashRoute } from '@/lib/router';
import type { Merchant } from '@/lib/types';

interface ScannedCustomerInfo {
  customer_merchant_id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  tier: string;
  total_visits: number;
  balance: number;
  scan_nonce?: string;
}

type Mode = 'menu' | 'camera' | 'manual';

type AwardState =
  | { kind: 'idle' }
  | { kind: 'customer'; customer: ScannedCustomerInfo }
  | { kind: 'done'; customer: ScannedCustomerInfo; points: number; stamps: number; newBalance: number };

type VerifyState =
  | { kind: 'idle' }
  | { kind: 'result'; ok: boolean; title: string; detail: string };

function CameraScanner({ onFound }: { onFound: (code: string) => void }) {
  const [status, setStatus] = useState<'starting' | 'scanning' | 'denied' | 'unsupported'>('starting');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const foundRef = useRef(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => () => stop(), [stop]);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    try {
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        const scale = Math.min(1, 480 / video.videoWidth);
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
          if (code?.data && !foundRef.current) {
            const value = code.data;
            if (value.startsWith('DUKAAN+')) {
              foundRef.current = true;
              stop();
              setTimeout(() => onFound(value), 400);
              return;
            }
          }
        }
      }
    } catch {
      // skip malformed frames
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [onFound, stop]);

  const start = useCallback(async () => {
    setStatus('starting');
    foundRef.current = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      await video.play();
      setStatus('scanning');
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setStatus('denied');
    }
  }, [tick]);

  useEffect(() => { start(); }, [start]);

  if (status === 'denied' || status === 'unsupported') {
    return (
      <div className="h-72 rounded-2xl bg-navy-900 flex flex-col items-center justify-center text-center px-6">
        <CameraOff className="w-8 h-8 text-navy-300 mb-3" />
        <p className="text-sm font-semibold text-white">{status === 'denied' ? 'Camera blocked' : 'Camera unavailable'}</p>
        <p className="mt-1 text-xs text-navy-300">Use the code below the camera instead — the customer can show it or dictate it.</p>
      </div>
    );
  }

  return (
    <div className="relative h-72 rounded-2xl overflow-hidden bg-navy-900">
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted autoPlay playsInline />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-52 h-52 rounded-2xl border-2 border-mint-400/80 shadow-[0_0_0_9999px_rgba(10,21,37,0.45)]" />
      </div>
      {status === 'starting' && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-900/80">
          <RefreshCw className="w-6 h-6 text-mint-400 animate-spin" />
        </div>
      )}
    </div>
  );
}

export function MerchantCounterPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState('');
  const [mode, setMode] = useState<Mode>('menu');
  const [code, setCode] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [award, setAward] = useState<AwardState>({ kind: 'idle' });
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [awarding, setAwarding] = useState(false);
  const [awardError, setAwardError] = useState<string | null>(null);
  const [verify, setVerify] = useState<VerifyState>({ kind: 'idle' });
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [searchPhone, setSearchPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showAwardModal, setShowAwardModal] = useState(false);
  const [pointsPreview, setPointsPreview] = useState<{ points: number; stamps: number } | null>(null);
  const customerRef = useRef<ScannedCustomerInfo | null>(null);
  const [program, setProgram] = useState<{ points_per_rupee: number; type: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id, merchants(name)')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (staffData) {
        setMerchantId((staffData as any).merchant_id);
        setMerchantName(((staffData as any).merchants as Merchant)?.name || '');
        const { data: prog } = await supabase
          .from('loyalty_programs')
          .select('points_per_rupee, type')
          .eq('merchant_id', (staffData as any).merchant_id)
          .maybeSingle();
        setProgram((prog as any) || null);
      }
      setLoading(false);
    })();
  }, [profile]);

  const mapLookup = (res: { found?: boolean } & Partial<ScannedCustomerInfo>, fallbackUserId = ''): ScannedCustomerInfo | null => {
    if (!res.found) return null;
    return {
      customer_merchant_id: res.customer_merchant_id || '',
      user_id: res.user_id || fallbackUserId,
      full_name: res.full_name || null,
      phone: res.phone || null,
      tier: res.tier || 'standard',
      total_visits: res.total_visits || 0,
      balance: res.balance || 0,
      scan_nonce: res.scan_nonce,
    };
  };

  const lookupByPhone = async (phone: string): Promise<ScannedCustomerInfo | null> => {
    if (!merchantId) return null;
    const { data, error } = await supabase.rpc('merchant_counter_lookup', {
      p_merchant_id: merchantId,
      p_user_id: null,
      p_phone: phone,
    });
    if (error) return null;
    const res = (data || {}) as { found?: boolean } & Partial<ScannedCustomerInfo>;
    return mapLookup(res);
  };

  const openAward = (customer: ScannedCustomerInfo) => {
    customerRef.current = customer;
    setAward({ kind: 'customer', customer });
    setAmount('');
    setNote('');
    setAwardError(null);
    setShowAwardModal(true);
  };

  const handleCodeFound = async (raw: string) => {
    setCode('');
    if (!merchantId) return;
    const nonce = parseLiveScanNonce(raw);
    if (nonce) {
      setCodeLoading(true);
      const { data, error } = await supabase.rpc('lookup_scan_challenge', {
        p_nonce: nonce,
        p_merchant_id: merchantId,
      });
      setCodeLoading(false);
      setMode('menu');
      if (error && isMissingRpc(error.message)) {
        setVerify({
          kind: 'result',
          ok: false,
          title: 'Use phone lookup',
          detail: 'Live QR is not on this shop yet. Find the member by mobile number, then type the bill.',
        });
        return;
      }
      const res = (data || {}) as { found?: boolean; reason?: string } & Partial<ScannedCustomerInfo>;
      if (error || !res.found) {
        const reason = res.reason;
        const detail =
          reason === 'expired' ? 'This QR expired. Ask them to open the card again.' :
          reason === 'used' ? 'This code was already used. A screenshot will not work — ask for a fresh QR.' :
          reason === 'wrong_shop' ? 'This card is for a different shop.' :
          'Ask the customer to open DUKAAN+ and show a live card QR.';
        setVerify({ kind: 'result', ok: false, title: 'Scan not accepted', detail });
        return;
      }
      openAward({ ...mapLookup(res)!, scan_nonce: nonce });
      return;
    }

    const userId = parseCustomerScanPayload(raw);
    setMode('menu');
    if (!userId) {
      setVerify({
        kind: 'result',
        ok: false,
        title: 'That QR cannot award points',
        detail: 'Ask the customer to open DUKAAN+ and tap Show my QR, or look them up by mobile number.',
      });
      return;
    }
    setCodeLoading(true);
    const { data, error } = await supabase.rpc('merchant_counter_lookup', {
      p_merchant_id: merchantId,
      p_user_id: userId,
    });
    setCodeLoading(false);
    const customer = mapLookup((data || {}) as { found?: boolean } & Partial<ScannedCustomerInfo>, userId);
    if (error || !customer) {
      setVerify({ kind: 'result', ok: false, title: 'Customer not found', detail: 'This QR is not a member of your shop yet. Ask them to join first.' });
      return;
    }
    openAward(customer);
  };

  const computeAward = (value: string) => {
    setAmount(value);
    const amt = parseFloat(value);
    if (!amt || amt <= 0) { setPointsPreview(null); return; }
    const per = program?.points_per_rupee || 1;
    const stamps = program?.type === 'stamps' || program?.type === 'hybrid' ? 1 : 0;
    setPointsPreview({ points: Math.floor(amt * per), stamps });
  };

  const confirmAward = async () => {
    const customer = customerRef.current;
    if (!merchantId || !customer || !amount) return;
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setAwardError('Enter a valid amount'); return; }
    setAwarding(true);
    setAwardError(null);
    const per = program?.points_per_rupee || 1;
    const points = Math.floor(amt * per);
    const stamps = program?.type === 'stamps' || program?.type === 'hybrid' ? 1 : 0;
    const earnArgs: Record<string, unknown> = {
      p_merchant_id: merchantId,
      p_user_id: customer.user_id,
      p_amount: amt,
      p_points: points,
      p_stamps: stamps,
      p_transaction_type: 'purchase',
      p_idempotency_key: `counter_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      p_staff_id: profile?.id || null,
      p_note: note || 'Counter award',
    };
    if (customer.scan_nonce) earnArgs.p_scan_nonce = customer.scan_nonce;
    let { data, error } = await supabase.rpc('process_earn', earnArgs);
    if (error && customer.scan_nonce && /p_scan_nonce|could not find the function/i.test(error.message)) {
      delete earnArgs.p_scan_nonce;
      ({ data, error } = await supabase.rpc('process_earn', earnArgs));
    }
    setAwarding(false);
    if (error) {
      setAwardError(error.message);
      return;
    }
    const result = (data || {}) as { new_balance?: number; points_earned?: number; stamps_earned?: number };
    setShowAwardModal(false);
    setAward({
      kind: 'done',
      customer,
      points: result.points_earned ?? points,
      stamps: result.stamps_earned ?? stamps,
      newBalance: result.new_balance ?? 0,
    });
  };

  const verifyCode = async () => {
    if (!merchantId || !code.trim()) return;
    setVerifyLoading(true);
    const { data, error } = await supabase.rpc('verify_redemption', {
      p_code: code.trim().toUpperCase(),
      p_merchant_id: merchantId,
      p_staff_id: profile?.id || null,
    });
    setVerifyLoading(false);
    setCode('');
    if (error) {
      setVerify({ kind: 'result', ok: false, title: 'Code not accepted', detail: error.message });
      return;
    }
    setVerify({ kind: 'result', ok: true, title: 'Reward redeemed', detail: 'Give the customer their reward. The code is now marked as used and cannot be shown again.' });
  };

  const runPhoneSearch = async () => {
    setSearchError(null);
    if (!searchPhone.trim()) return;
    setSearching(true);
    const customer = await lookupByPhone(searchPhone);
    setSearching(false);
    if (!customer) {
      setSearchError('No member found with that number. Check the number or ask them to join first.');
      return;
    }
    setSearchPhone('');
    openAward(customer);
  };

  if (loading) return <DashboardLayout activePage="counter"><Spinner className="py-20" /></DashboardLayout>;
  if (!merchantId) {
    return (
      <DashboardLayout activePage="counter">
        <EmptyState
          title="Create your shop first"
          description="The counter stamps visits after your QR is live."
          action={<Button onClick={() => navigate('/app/merchant/onboarding')}>Set up the shop</Button>}
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout activePage="counter">
      <div className="max-w-xl space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Counter</h1>
          <p className="text-sm text-navy-400 mt-1">Scan a live card QR, then type the bill. Points are calculated from the rupees you enter — not from the QR.</p>
        </div>

        {/* Award result banner */}
        {award.kind === 'done' && (
          <div className="rounded-2xl border-2 border-mint-200 bg-mint-50 p-5 animate-fade-in-up">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-mint-600" />
              </div>
              <div>
                <p className="font-bold text-navy-800">Points awarded</p>
                <p className="text-xs text-navy-500">
                  {award.customer.full_name || 'Customer'} · new balance {award.newBalance.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
            <div className="mt-3 flex gap-2 text-sm font-semibold">
              <span className="badge-mint badge"><TrendingUp className="w-3.5 h-3.5 inline mr-1" /> +{award.points} points</span>
              {award.stamps > 0 && <span className="badge-navy badge"><Stamp className="w-3.5 h-3.5 inline mr-1" /> +{award.stamps} stamp</span>}
            </div>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => setAward({ kind: 'idle' })}>
              Next customer <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Main actions */}
        {award.kind !== 'done' && (
          <div className="card p-5 space-y-4">
            {mode === 'menu' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setMode('camera')} className="rounded-xl border border-navy-100 p-5 text-center hover:border-mint-400 hover:bg-mint-50/50 transition-colors">
                    <Camera className="w-7 h-7 text-mint-600 mx-auto mb-2" />
                    <p className="text-sm font-bold text-navy-800">Scan customer QR</p>
                    <p className="mt-0.5 text-xs text-navy-400">Award points in two taps</p>
                  </button>
                  <button onClick={() => setMode('manual')} className="rounded-xl border border-navy-100 p-5 text-center hover:border-mint-400 hover:bg-mint-50/50 transition-colors">
                    <Keyboard className="w-7 h-7 text-navy-500 mx-auto mb-2" />
                    <p className="text-sm font-bold text-navy-800">Type a code</p>
                    <p className="mt-0.5 text-xs text-navy-400">Accept a customer's reward</p>
                  </button>
                </div>
                <div className="flex items-center gap-2 pt-1 flex-nowrap">
                  <UserIcon className="w-4 h-4 text-navy-400 flex-shrink-0" />
                  <Input
                    className="flex-1 min-w-0"
                    placeholder="Find by mobile number…"
                    value={searchPhone}
                    onChange={(e) => setSearchPhone(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') runPhoneSearch(); }}
                  />
                  <Button size="sm" variant="secondary" loading={searching} onClick={runPhoneSearch}>
                    <Search className="w-4 h-4" />
                  </Button>
                </div>
                {searchError && <p className="text-xs text-red-600">{searchError}</p>}
                <p className="text-[11px] text-navy-400">Phone lookup is only for when the customer is at the till. A screenshot sent over WhatsApp is not a visit.</p>
              </>
            )}

            {mode === 'camera' && (
              <div className="space-y-3">
                <CameraScanner onFound={handleCodeFound} />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-navy-400 flex items-center gap-1.5"><ScanLine className="w-3.5 h-3.5 text-mint-500" /> Point at the customer's loyalty QR</p>
                  <button onClick={() => setMode('menu')} className="text-xs font-semibold text-navy-500 hover:text-navy-700">Cancel</button>
                </div>
              </div>
            )}

            {mode === 'manual' && (
              <div className="space-y-3">
                <Input label="Redemption code" placeholder="e.g. 4F7A2B9C" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <div className="flex gap-2">
                  <Button className="flex-1" loading={verifyLoading} disabled={code.trim().length < 4} onClick={verifyCode}>
                    <BadgeCheck className="w-4 h-4" /> Verify code
                  </Button>
                  <Button variant="secondary" onClick={() => setMode('menu')}>Cancel</Button>
                </div>
                <p className="text-xs text-navy-400">Found a QR instead? Go back and scan it — both work.</p>
                <button onClick={() => setMode('camera')} className="text-xs font-semibold text-mint-600 hover:text-mint-700 flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" /> Or scan a customer QR
                </button>
              </div>
            )}
          </div>
        )}

        {/* Recent verify result */}
        {verify.kind === 'result' && (
          <div className={`rounded-2xl p-5 border-2 ${verify.ok ? 'border-mint-200 bg-mint-50' : 'border-red-200 bg-red-50'} animate-fade-in-up`}>
            <div className="flex items-start gap-3">
              {verify.ok ? <BadgeCheck className="w-6 h-6 text-mint-600" /> : <XCircle className="w-6 h-6 text-red-500" />}
              <div>
                <p className={`font-bold ${verify.ok ? 'text-navy-800' : 'text-red-700'}`}>{verify.title}</p>
                <p className="mt-0.5 text-sm text-navy-500">{verify.detail}</p>
              </div>
            </div>
            <button onClick={() => setVerify({ kind: 'idle' })} className="mt-3 text-xs font-semibold text-navy-500 hover:text-navy-700">Dismiss</button>
          </div>
        )}

        {/* Award modal */}
        <Modal open={showAwardModal} onClose={() => setShowAwardModal(false)} title="Award points">
          {award.kind === 'customer' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-navy-50 p-3">
                <div className="w-10 h-10 rounded-full bg-mint-400 flex items-center justify-center font-bold text-navy-800">
                  {(award.customer.full_name || 'C')[0].toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-navy-800">{award.customer.full_name || 'Customer'}</p>
                  <p className="text-xs text-navy-400">{award.customer.phone || '—'} · {award.customer.total_visits} visits</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-navy-800 tabular-nums">{award.customer.balance}</p>
                  <p className="text-[10px] text-navy-400">points now</p>
                </div>
              </div>
              <Input label="Bill amount (₹)" type="number" value={amount} onChange={(e) => computeAward(e.target.value)} placeholder="450" hint={`Points = ₹ bill × ${program?.points_per_rupee ?? 1}. Match the till, not a guess.`} />
              {pointsPreview && (
                <div className="flex gap-2">
                  <span className="badge-mint badge"><TrendingUp className="w-3.5 h-3.5 inline mr-1" /> +{pointsPreview.points} points</span>
                  {pointsPreview.stamps > 0 && <span className="badge-navy badge"><Stamp className="w-3.5 h-3.5 inline mr-1" /> +{pointsPreview.stamps} stamp</span>}
                </div>
              )}
              <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Table 4, birthday bonus…" />
              {awardError && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{awardError}</div>}
              <Button className="w-full" loading={awarding} disabled={!amount} onClick={confirmAward}>Award points</Button>
            </div>
          )}
        </Modal>
      </div>
    </DashboardLayout>
  );
}
