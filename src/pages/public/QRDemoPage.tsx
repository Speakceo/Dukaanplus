import { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import QRCodeLib from 'qrcode';
import { ArrowLeft, QrCode, Camera, CameraOff, CheckCircle2, RefreshCw, Smartphone, Store, MousePointerClick, PlusSquare } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useHashRoute } from '@/lib/router';
import { detectPlatform, saveWalletPass } from '@/lib/walletPass';
import { InstallGuideOverlay } from '@/components/public/InstallGuideOverlay';
import { supabase } from '@/lib/supabase';
import { merchantJoinUrl } from '@/lib/join';

const DEMO_MERCHANT = {
  id: 'brew-co',
  name: 'Brew & Co',
  tagline: 'Speciality coffee — Indiranagar',
  accent: '#65D6B0',
  program: 'Brew Club',
  tier: 'Gold member',
  points: 120,
};

const DEMO_MERCHANT_ID = '01ee689a-f66a-4c1a-ab32-ca5c3cc2e50e';
const QR_VALUE = merchantJoinUrl(DEMO_MERCHANT_ID);

/* ---------------- Counter QR panel (real, scannable QR) ---------------- */

function CounterQR() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrSrc, setQrSrc] = useState<string | null>(null);

  useEffect(() => {
    const siteUrl = QR_VALUE;
    QRCodeLib.toDataURL(siteUrl, {
      width: 440,
      margin: 2,
      color: { dark: '#142B46', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    }).then(setQrSrc).catch(() => {});
  }, []);

  return (
    <div className="card-dark p-6 sm:p-8 flex flex-col items-center">
      <div className="flex items-center gap-2 self-start mb-5">
        <Store className="w-4 h-4 text-mint-400" />
        <span className="text-xs font-semibold text-mint-400 tracking-wide">MERCHANT COUNTER</span>
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-navy-lg">
        {qrSrc ? <img src={qrSrc} alt={`DUKAAN+ join QR for ${DEMO_MERCHANT.name}`} width={220} height={220} /> : <div className="w-[220px] h-[220px] skeleton" />}
      </div>
      <p className="mt-5 text-sm text-navy-200 text-center">
        A real DUKAAN+ join QR for <span className="font-semibold text-white">{DEMO_MERCHANT.name}</span>.
        Scan it with the phone on the right — or with your own phone camera.
      </p>
      <p className="mt-2 text-xs text-navy-400 text-center">Printing this on a counter card or table tent is all a merchant needs.</p>
    </div>
  );
}

/* ---------------- Phone frame (what the customer sees) ---------------- */

function PhoneFrame({ children, step, onStep }: { children: React.ReactNode; step: number; onStep: (n: number) => void }) {
  const steps = ['Scan', 'Join', 'Install'];
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-2 self-start mb-4 px-1">
        <Smartphone className="w-4 h-4 text-violet-500" />
        <span className="text-xs font-semibold text-violet-600 tracking-wide">WHAT THE CUSTOMER SEES</span>
      </div>
      <div className="relative w-[300px] sm:w-[330px] rounded-[2.5rem] bg-navy-900 p-2.5 shadow-navy-lg border border-navy-700">
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-6 bg-navy-900 rounded-b-2xl z-20" />
        <div className="rounded-[2rem] overflow-hidden bg-navy-50 relative" style={{ height: 560 }}>
          <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-6 pt-2 text-[10px] font-semibold text-navy-700 bg-transparent">
            <span>9:41</span>
            <span className="tabular-nums">5G · 87%</span>
          </div>
          <div className="h-full overflow-y-auto scrollbar-thin">{children}</div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-1.5">
        {steps.map((label, i) => (
          <button
            key={label}
            onClick={() => onStep(i + 1)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${step === i + 1 ? 'bg-navy-800 text-white' : 'bg-navy-100 text-navy-500 hover:bg-navy-200'}`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Scanner view (inside phone) ---------------- */

type ScanState = 'idle' | 'starting' | 'scanning' | 'denied' | 'unsupported' | 'found';

function ScannerView({ onFound }: { onFound: () => void }) {
  const [state, setState] = useState<ScanState>('idle');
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
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
        // Downscale large frames — faster detection and avoids jsQR dimension errors
        const scale = Math.min(1, 480 / video.videoWidth);
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
          if (code?.data && !foundRef.current) {
            const isDukaanPlus = code.data.startsWith('dukaanplus://') || code.data.includes('/join?merchant=');
            if (isDukaanPlus) {
              foundRef.current = true;
              stop();
              setState('found');
              setTimeout(onFound, 900);
              return;
            }
          }
        }
      }
    } catch {
      // Malformed frame (e.g. zero-size video) — skip and keep scanning
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [onFound, stop]);

  const start = useCallback(async () => {
    setState('starting');
    foundRef.current = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unsupported');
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
      setState('scanning');
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setState('denied');
    }
  }, [tick]);

  const simulate = () => {
    stop();
    setState('found');
    setTimeout(onFound, 700);
  };

  if (state === 'found') {
    return (
      <div className="h-full flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-mint-100 flex items-center justify-center mb-4 animate-scale-in">
          <CheckCircle2 className="w-8 h-8 text-mint-600" />
        </div>
        <h3 className="text-lg font-bold text-navy-800">QR recognised</h3>
        <p className="mt-1 text-sm text-navy-400">Opening {DEMO_MERCHANT.name}…</p>
      </div>
    );
  }

  if (state === 'scanning' || state === 'starting') {
    return (
      <div className="h-full flex flex-col">
        <div className="px-5 pt-10 pb-3 text-center bg-navy-900">
          <p className="text-sm font-semibold text-white">{DEMO_MERCHANT.name}</p>
          <p className="text-xs text-navy-300 mt-0.5">Point the camera at the counter QR</p>
        </div>
        <div className="relative flex-1 bg-navy-900 overflow-hidden">
          <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted autoPlay playsInline />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-44 h-44 rounded-2xl border-2 border-mint-400/80 shadow-[0_0_0_9999px_rgba(10,21,37,0.45)]" />
          </div>
          {state === 'starting' && (
            <div className="absolute inset-0 flex items-center justify-center bg-navy-900/80">
              <RefreshCw className="w-6 h-6 text-mint-400 animate-spin" />
            </div>
          )}
        </div>
        <div className="bg-navy-900 px-4 py-3 flex justify-center">
          <button onClick={() => { stop(); setState('idle'); }} className="text-xs font-medium text-navy-300 hover:text-white transition-colors">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center px-6 text-center bg-navy-50">
      <div className="w-16 h-16 rounded-2xl bg-white border border-navy-100 flex items-center justify-center mb-4 shadow-navy">
        {state === 'denied' ? <CameraOff className="w-8 h-8 text-navy-400" /> : <QrCode className="w-8 h-8 text-navy-400" />}
      </div>
      <h3 className="text-lg font-bold text-navy-800">
        {state === 'denied' ? 'Camera blocked' : state === 'unsupported' ? 'Camera unavailable' : 'Scan to join'}
      </h3>
      <p className="mt-1.5 text-sm text-navy-400">
        {state === 'denied'
          ? 'Allow camera access in browser settings, then try again.'
          : state === 'unsupported'
            ? 'Camera scanning needs Safari (iPhone) or Chrome (Android).'
            : 'In a real store, the customer taps this after their camera opens the QR.'}
      </p>
      <button onClick={start} className="mt-5 btn-primary">
        <Camera className="w-4 h-4" /> {state === 'denied' ? 'Try again' : 'Open camera'}
      </button>
      <button onClick={simulate} className="mt-3 btn-ghost text-sm text-navy-600">
        <MousePointerClick className="w-4 h-4" /> No camera? Simulate the scan
      </button>
    </div>
  );
}

/* ---------------- Join view (inside phone, after scan) ---------------- */

function JoinView({ onAddPass }: { onAddPass: (msg: string) => void }) {
  const platform = detectPlatform();
  const [saving, setSaving] = useState(false);
  const handleAddPass = async () => {
    setSaving(true);
    // Desktop is a preview: show the instruction steps the phone flow displays
    const result = platform === 'desktop'
      ? { ok: true, message: 'pwa-guide-desktop' }
      : await saveWalletPass(DEMO_MERCHANT_ID, DEMO_MERCHANT.name, platform);
    setSaving(false);
    onAddPass(result.message);
  };
  return (
    <div className="h-full flex flex-col px-4 pt-10 pb-4 animate-fade-in-up">
      <div className="rounded-2xl overflow-hidden shadow-navy bg-white">
        <div className="px-5 py-4" style={{ background: `linear-gradient(135deg, ${DEMO_MERCHANT.accent}, #45C49D)` }}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-navy-800/70 tracking-widest uppercase">{DEMO_MERCHANT.program}</span>
            <span className="text-[10px] font-semibold text-navy-800 bg-white/60 px-2 py-0.5 rounded-full">{DEMO_MERCHANT.tier}</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-navy-900 tabular-nums">{DEMO_MERCHANT.points} <span className="text-xs font-bold">points</span></p>
          <p className="text-[11px] text-navy-800/70">{DEMO_MERCHANT.name} · {DEMO_MERCHANT.tagline}</p>
        </div>
        <div className="bg-white px-5 py-3 flex items-center justify-between">
          <span className="text-xs text-mint-600 font-semibold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Joined just now</span>
          <span className="text-xs text-navy-400">10 seconds, no app</span>
        </div>
      </div>

      <div className="mt-4 card p-4">
        <p className="text-sm font-bold text-navy-800">Add to your home screen</p>
        <p className="mt-0.5 text-xs text-navy-400">The card becomes an app icon — tap it any time, balance always live.</p>
        <div className="mt-3 space-y-2">
          <button onClick={handleAddPass} disabled={saving} className="btn-dark w-full disabled:opacity-60">
            <PlusSquare className="w-4 h-4" /> Add to home screen
          </button>
          <p className="text-[10px] text-navy-400 text-center">
            {platform === 'ios'
              ? 'One tap, then two guided taps in Safari — takes 5 seconds.'
              : platform === 'android'
                ? 'One tap, then confirm the browser\'s install prompt.'
                : 'Works on every iPhone and Android — no app store needed.'}
          </p>
        </div>
      </div>

      <div className="mt-4 card p-4">
        <p className="text-sm font-bold text-navy-800">What happens next</p>
        <div className="mt-2 space-y-2 text-xs text-navy-500">
          <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Earn points automatically on every visit</div>
          <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Rewards and offers appear here</div>
          <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-mint-500 flex-shrink-0" /> Redeem with a one-time code at the counter</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Overlay: install result or guided steps ---------------- */

function WalletPassPreview({ onClose, savedMsg }: { onClose: () => void; savedMsg: string }) {
  return (
    <InstallGuideOverlay
      result={savedMsg}
      platform={detectPlatform()}
      merchantName={DEMO_MERCHANT.name}
      accent={DEMO_MERCHANT.accent}
      onClose={onClose}
    />
  );
}

/* ---------------- Page ---------------- */

type DemoStep = 1 | 2 | 3;

export function QRDemoPage() {
  const { navigate } = useHashRoute();
  const [joined, setJoined] = useState(false);
  const [passShown, setPassShown] = useState(false);
  const [savedMsg, setSavedMsg] = useState('pwa-installed');
  const [step, setStep] = useState<DemoStep>(1);

  useEffect(() => {
    // Ensure a demo session exists so the real wallet save works on a phone
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) supabase.auth.signInWithPassword({ email: 'demo@minto.app', password: 'MintoDemo!2026' });
    });
  }, []);

  const handleFound = () => {
    setJoined(true);
    setStep(2);
  };

  return (
    <div className="min-h-screen bg-navy-50">
      <header className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-navy-500 hover:text-navy-800 text-sm font-medium transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to dukaanplus.in
          </button>
          <Logo size={34} />
          <h1 className="mt-6 display text-3xl lg:text-4xl text-balance max-w-2xl">
            The 10-second join, live.
          </h1>
          <p className="mt-3 text-lg text-navy-500 max-w-2xl">
            Left: the merchant's counter QR. Right: exactly what the customer sees on their phone — scan, join, add to home screen.
          </p>
        </div>
      </header>

      <main className="container-dukaan px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid lg:grid-cols-2 gap-8 max-w-4xl mx-auto items-start">
          <CounterQR />
          <PhoneFrame step={step} onStep={(n) => { if (n === 2 && !joined) return; setStep(n as DemoStep); }}>
            {step === 1 && !joined ? (
              <ScannerView onFound={handleFound} />
            ) : (
              <JoinView onAddPass={(msg) => { setSavedMsg(msg); setPassShown(true); setStep(3); }} />
            )}
          </PhoneFrame>
        </div>

        <div className="max-w-4xl mx-auto mt-8 card p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-mint-50 border border-mint-100 flex items-center justify-center flex-shrink-0">
              <QrCode className="w-5 h-5 text-mint-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-800">How this works in production</h3>
              <p className="mt-1 text-sm text-navy-400 leading-relaxed">
                Every merchant branch gets a unique QR. A customer scans it with the built-in iPhone or Android
                camera, verifies their phone once, and the loyalty card is created instantly — then saved to the
                home screen as a web app with a live-updating balance.
              </p>
            </div>
          </div>
        </div>
      </main>

      {passShown && <WalletPassPreview onClose={() => setPassShown(false)} savedMsg={savedMsg} />}
    </div>
  );
}
