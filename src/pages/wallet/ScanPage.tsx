import { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute, parseRoute } from '@/lib/router';
import { QrCode, Search, ArrowRight, Check, Camera, CameraOff } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { enrollInMerchant, parseJoinPayload } from '@/lib/join';
import type { Merchant } from '@/lib/types';

function CameraScanner({ onFound }: { onFound: (code: string) => void }) {
  const [status, setStatus] = useState<'starting' | 'scanning' | 'denied' | 'unsupported'>('starting');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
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
          if (code?.data && !foundRef.current && parseJoinPayload(code.data)) {
            foundRef.current = true;
            stop();
            onFound(code.data);
            return;
          }
        }
      }
    } catch {
      /* skip */
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [onFound, stop]);

  useEffect(() => {
    (async () => {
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
    })();
  }, [tick]);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-navy-900 aspect-square">
      <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
      <canvas ref={canvasRef} className="hidden" />
      {status !== 'scanning' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 px-6 text-center">
          <CameraOff className="w-8 h-8 text-navy-300" />
          <p className="text-sm">
            {status === 'denied' ? 'Camera blocked — search for the shop below.' : status === 'unsupported' ? 'Camera not available on this device.' : 'Starting camera…'}
          </p>
        </div>
      )}
    </div>
  );
}

export function ScanPage() {
  const { user } = useAuth();
  const { route, navigate } = useHashRoute();
  const { segments } = parseRoute(route);
  const presetMerchantId = segments[2] === 'join' ? segments[3] : undefined;
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [joinMerchantId, setJoinMerchantId] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [joinedCardId, setJoinedCardId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);

  const joinMerchant = async (merchantId: string) => {
    if (!user) return;
    setJoining(true);
    setJoinMerchantId(merchantId);
    setError(null);
    const { id, error: insertError, already } = await enrollInMerchant(merchantId, user.id);
    if (insertError || !id) {
      setError(insertError || 'Could not join this shop');
    } else {
      setJoinedCardId(id);
      setAlreadyMember(Boolean(already));
      setJoined(true);
    }
    setJoining(false);
  };

  useEffect(() => {
    if (presetMerchantId && user) {
      joinMerchant(presetMerchantId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetMerchantId, user?.id]);

  const searchMerchants = async (query: string) => {
    setLoading(true);
    setSearched(true);
    const { data } = await supabase
      .from('merchants')
      .select('*')
      .in('status', ['trial', 'active'])
      .or(`name.ilike.%${query}%,slug.ilike.%${query}%,industry.ilike.%${query}%`)
      .limit(10);
    setMerchants((data as Merchant[]) || []);
    setLoading(false);
  };

  const onCameraFound = (raw: string) => {
    const merchantId = parseJoinPayload(raw);
    if (merchantId) navigate(`/join?merchant=${merchantId}`);
  };

  return (
    <WalletLayout activeTab="scan">
      <div className="p-4 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Join a business</h1>
          <p className="mt-1 text-sm text-navy-400">Scan the counter QR, or search the shop by name.</p>
        </div>

        {camera ? (
          <CameraScanner onFound={onCameraFound} />
        ) : (
          <div className="card p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-4">
              <QrCode className="w-8 h-8 text-mint-600" />
            </div>
            <p className="text-sm font-semibold text-navy-700">Camera QR scanner</p>
            <p className="mt-1 text-xs text-navy-400">Point at the shop’s counter QR. If the camera is blocked, search below.</p>
            <Button variant="secondary" className="mt-4 w-full" onClick={() => setCamera(true)}>
              <Camera className="w-4 h-4" /> Open camera scanner
            </Button>
          </div>
        )}

        <Input
          placeholder="Search for a business..."
          onChange={(e) => { if (e.target.value.length > 2) searchMerchants(e.target.value); }}
          icon={<Search className="w-4 h-4" />}
        />

        {loading && <Spinner className="py-10" />}

        {!loading && searched && merchants.length === 0 && (
          <EmptyState title="No businesses found" description="Try a different search term." />
        )}

        {!loading && merchants.length > 0 && (
          <div className="space-y-2.5">
            {merchants.map((m) => (
              <div key={m.id} className="card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: m.brand_color + '20' }}>
                    <QrCode className="w-5 h-5" style={{ color: m.brand_color }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy-800">{m.name}</p>
                    <p className="text-xs text-navy-400">{m.industry} · {m.tagline || 'Join their loyalty programme'}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  loading={joining && joinMerchantId === m.id}
                  onClick={() => joinMerchant(m.id)}
                >
                  Join
                </Button>
              </div>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        {joined && (
          <div className="card p-6 text-center border-2 border-mint-200">
            <div className="w-12 h-12 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6 text-mint-600" />
            </div>
            <p className="text-lg font-bold text-navy-800">{alreadyMember ? 'Already on your wallet' : "You're in!"}</p>
            <p className="mt-1 text-sm text-navy-400">
              {alreadyMember ? 'This shop is already on your card list.' : 'Your loyalty card has been added to your wallet.'}
            </p>
            <Button className="mt-4" onClick={() => navigate(joinedCardId ? `/app/wallet/card/${joinedCardId}` : '/app/wallet/cards')}>
              View my cards <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </WalletLayout>
  );
}
