import { useEffect, useRef, useState } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { useHashRoute } from '@/lib/router';
import {
  ArrowRight, Camera, Download, ImagePlus, Mic, Pause, Share2, Upload, Video,
} from 'lucide-react';
import {
  decodeAudioFromFile,
  detectKeepRanges,
  keptDuration,
  loadImage,
  mixToMono,
  renderVerticalReel,
  wordsFromTranscript,
  type CaptionWord,
  type KeepRange,
} from '@/lib/reelEngine';
import type { Merchant } from '@/lib/types';

type Step = 1 | 2 | 3 | 4;
type Style = 'shop' | 'founder';

const PROCESS_LABELS = ['Cutting pauses', 'Adding captions', 'Designing graphics', 'Framing 9:16', 'Mixing sound'];

export function MerchantReelsPage() {
  const { profile } = useAuth();
  const { navigate } = useHashRoute();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [logo, setLogo] = useState<string | null>(null);
  const [style, setStyle] = useState<Style>('shop');
  const [music, setMusic] = useState(true);
  const [offer, setOffer] = useState('');
  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ label: '', pct: 0 });
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kept, setKept] = useState<{ raw: number; cut: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const recordRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id, merchants(*)')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!staffData) {
        navigate('/app/merchant/onboarding');
        return;
      }
      const row = staffData as unknown as { merchant_id: string; merchants: Merchant };
      setMerchantId(row.merchant_id);
      setMerchant(row.merchants);
      if (row.merchants?.logo_url) setLogo(row.merchants.logo_url);
      if (row.merchants?.tagline) setOffer((o) => o || row.merchants.tagline || '');
      const { data: program } = await supabase
        .from('loyalty_programs')
        .select('stamp_reward, stamp_goal')
        .eq('merchant_id', row.merchant_id)
        .eq('is_active', true)
        .maybeSingle();
      if (program?.stamp_reward) {
        setOffer((o) => o || `${program.stamp_goal || 10} visits = ${program.stamp_reward}`);
      }
    })();
  }, [profile]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result) URL.revokeObjectURL(result);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, [previewUrl, result]);

  const setClip = (f: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResult(null);
  };

  const startRecord = async () => {
    setError(null);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 1080, height: 1920 },
      audio: true,
    });
    streamRef.current = stream;
    chunksRef.current = [];
    const rec = new MediaRecorder(stream);
    recordRef.current = rec;
    rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'video/webm' });
      setClip(new File([blob], 'talk.webm', { type: blob.type }));
      setRecording(false);
    };
    rec.start();
    setRecording(true);

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const speech = new SR() as {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
        start: () => void;
        stop: () => void;
      };
      speech.continuous = true;
      speech.interimResults = true;
      speech.lang = 'en-IN';
      speech.onresult = (ev) => {
        let text = '';
        for (let i = 0; i < ev.results.length; i++) text += ev.results[i][0].transcript + ' ';
        setTranscript(text.trim());
      };
      speech.start();
      rec.addEventListener('stop', () => speech.stop());
    }
  };

  const stopRecord = () => recordRef.current?.stop();

  const addPhotos = (list: FileList | null) => {
    if (!list) return;
    const next = [...photos];
    Array.from(list).slice(0, 6 - next.length).forEach((f) => next.push(URL.createObjectURL(f)));
    setPhotos(next.slice(0, 6));
  };

  const makeReel = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setStep(4);
    try {
      setProgress({ label: PROCESS_LABELS[0], pct: 8 });
      let buffer: AudioBuffer | null = null;
      let ranges: KeepRange[] = [{ start: 0, end: 8 }];
      try {
        const decoded = await decodeAudioFromFile(file);
        buffer = decoded.buffer;
        ranges = detectKeepRanges(mixToMono(buffer), buffer.sampleRate);
        setKept({ raw: buffer.duration, cut: keptDuration(ranges) });
      } catch {
        setKept(null);
      }
      const cut = keptDuration(ranges);
      const words: CaptionWord[] = wordsFromTranscript(
        transcript || offer || merchant?.name || 'Welcome in',
        cut,
      );
      const photoImgs = await Promise.all(photos.map((src) => loadImage(src).catch(() => null)));
      const logoImg = logo ? await loadImage(logo).catch(() => null) : null;
      const blob = await renderVerticalReel({
        file,
        audio: buffer,
        ranges,
        words,
        photos: photoImgs.filter(Boolean) as HTMLImageElement[],
        logo: logoImg,
        shopName: merchant?.name || 'Your shop',
        offer: offer || merchant?.tagline || 'Come back this week',
        style,
        music,
        onProgress: (label, pct) => setProgress({ label, pct }),
      });
      if (result) URL.revokeObjectURL(result);
      setResult(URL.createObjectURL(blob));
      setProgress({ label: 'Your reel is ready', pct: 100 });
      if (merchantId) {
        await supabase.from('campaigns').insert({
          merchant_id: merchantId,
          name: `Reel · ${new Date().toLocaleDateString('en-IN')}`,
          type: 'whatsapp',
          channel: 'whatsapp',
          message: `New from ${merchant?.name || 'us'}: ${offer || 'scan our counter QR and collect stamps.'} Watch the reel, then visit.`,
          status: 'draft',
          audience_filter: { source: 'reel' },
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not finish this reel. Try a shorter clip.');
    } finally {
      setBusy(false);
    }
  };

  const shareWhatsApp = async () => {
    if (!result) return;
    const blob = await fetch(result).then((r) => r.blob());
    const shareFile = new File([blob], 'dukaan-reel.webm', { type: blob.type });
    if (navigator.canShare?.({ files: [shareFile] })) {
      await navigator.share({
        files: [shareFile],
        title: `${merchant?.name || 'Shop'} reel`,
        text: 'Made with DUKAAN+ Reels',
      });
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent('Our new reel is ready — posting from DUKAAN+.')}`, '_blank');
  };

  return (
    <DashboardLayout activePage="reels">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="display text-3xl lg:text-4xl">Drop the video. Forget editing.</h1>
          <p className="mt-2 text-navy-500 max-w-xl">
            Talk to your phone. DUKAAN+ cuts the pauses, frames you tall, burns captions and an end card — a reel for the counter, not an agency.
          </p>
        </div>

        <ol className="flex flex-wrap gap-2 text-sm">
          {[
            { n: 1, label: 'Talk' },
            { n: 2, label: 'Photos + logo' },
            { n: 3, label: 'Style' },
            { n: 4, label: 'Reel' },
          ].map((s) => (
            <li
              key={s.n}
              className={`rounded-full px-3 py-1.5 ${step === s.n ? 'bg-navy-800 text-navy-50' : 'bg-navy-100 text-navy-500'}`}
            >
              {s.n}. {s.label}
            </li>
          ))}
        </ol>

        {step === 1 && (
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-[1.75rem] bg-white border border-navy-100 p-6">
              <h2 className="text-lg font-semibold">Create a new reel</h2>
              <p className="mt-1 text-sm text-navy-500">Prop the phone, face a window, talk about today’s offer. Hindi, English, or both.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {!recording ? (
                  <Button onClick={startRecord}><Camera className="w-4 h-4" /> Record</Button>
                ) : (
                  <Button onClick={stopRecord}><Pause className="w-4 h-4" /> Stop</Button>
                )}
                <label className="btn-secondary cursor-pointer">
                  <Upload className="w-4 h-4" /> Upload clip
                  <input type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files?.[0] && setClip(e.target.files[0])} />
                </label>
              </div>
              {recording && (
                <p className="mt-4 flex items-center gap-2 text-sm text-navy-700">
                  <Mic className="w-4 h-4 text-red-600" /> Recording — just talk.
                </p>
              )}
              <label className="label mt-6">What should the graphic say?</label>
              <input
                className="input-field"
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                placeholder="Buy 9, get the 10th free"
              />
              <label className="label mt-4">Captions (optional — filled if we hear you)</label>
              <textarea
                className="input-field min-h-[88px]"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="We’ll caption whatever you said."
              />
            </div>
            <div className="rounded-[1.75rem] overflow-hidden bg-navy-800 aspect-[9/16] max-h-[560px] mx-auto w-full max-w-sm relative">
              {previewUrl ? (
                <video ref={videoRef} src={previewUrl} className="h-full w-full object-cover" playsInline muted controls />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-navy-50 p-8 text-center">
                  <Video className="w-10 h-10 opacity-60" />
                  <p className="mt-4 font-display italic text-2xl">On your counter. On Reels.</p>
                </div>
              )}
            </div>
            <div className="lg:col-span-2">
              <Button disabled={!file} onClick={() => setStep(2)}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-[1.75rem] bg-white border border-navy-100 p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Add your stuff</h2>
              <p className="text-sm text-navy-500 mt-1">Optional. Photos show while you talk. Logo lands on the end card.</p>
            </div>
            <div>
              <p className="label">Product photos · up to 6</p>
              <div className="flex flex-wrap gap-3">
                {photos.map((src) => (
                  <img key={src} src={src} alt="" className="h-24 w-24 object-cover rounded-2xl" />
                ))}
                {photos.length < 6 && (
                  <label className="h-24 w-24 rounded-2xl border border-dashed border-navy-300 flex items-center justify-center cursor-pointer hover:border-navy-800">
                    <ImagePlus className="w-5 h-5 text-navy-400" />
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
                  </label>
                )}
              </div>
            </div>
            <div>
              <p className="label">Logo · shown at the end</p>
              {logo ? (
                <img src={logo} alt="" className="h-20 w-20 object-contain rounded-2xl bg-navy-50 p-2" />
              ) : (
                <label className="btn-secondary inline-flex cursor-pointer">
                  Upload logo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setLogo(URL.createObjectURL(f));
                  }} />
                </label>
              )}
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={() => setStep(3)}>Continue <ArrowRight className="w-4 h-4" /></Button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="rounded-[1.75rem] bg-white border border-navy-100 p-6 space-y-6">
            <h2 className="text-lg font-semibold">Pick a style</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {([
                { id: 'shop' as const, title: 'Shop', desc: 'Offer card up top. Captions on the counter.' },
                { id: 'founder' as const, title: 'Founder', desc: 'Bigger words. You stay the picture.' },
              ]).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  className={`text-left rounded-3xl border p-5 ${style === s.id ? 'border-navy-800 bg-navy-50' : 'border-navy-100 hover:border-navy-400'}`}
                >
                  <p className="font-display text-2xl">{s.title}</p>
                  <p className="mt-1 text-sm text-navy-500">{s.desc}</p>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} />
              Soft bed under the voice (switch off any time)
            </label>
            {file && (
              <p className="text-sm text-navy-500">
                {file.name} · {(file.size / 1_000_000).toFixed(1)} MB
              </p>
            )}
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
              <Button onClick={makeReel} loading={busy}>
                Slide to make my reel <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="grid lg:grid-cols-[minmax(0,1fr)_280px] gap-6">
            <div className="rounded-[1.75rem] bg-navy-800 text-navy-50 p-8 min-h-[280px] flex flex-col justify-center">
              {busy && (
                <>
                  <p className="font-display italic text-3xl">{progress.label}</p>
                  <div className="mt-6 h-1.5 rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-mint-400 transition-all" style={{ width: `${progress.pct}%` }} />
                  </div>
                  <p className="mt-3 text-sm text-navy-300">{progress.pct}%</p>
                </>
              )}
              {error && <p className="text-red-200">{error}</p>}
              {!busy && result && (
                <>
                  <p className="font-display italic text-3xl">Your reel is ready</p>
                  {kept && (
                    <p className="mt-2 text-sm text-navy-300">
                      {kept.raw.toFixed(1)}s talking → {kept.cut.toFixed(1)}s after pauses.
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a href={result} download="dukaan-reel.webm" className="btn-primary !bg-navy-50 !text-navy-800">
                      <Download className="w-4 h-4" /> Download
                    </a>
                    <Button variant="secondary" className="!border-navy-500 !text-navy-50" onClick={shareWhatsApp}>
                      <Share2 className="w-4 h-4" /> Send on WhatsApp
                    </Button>
                    <Button variant="secondary" className="!border-navy-500 !text-navy-50" onClick={() => navigate('/app/merchant/campaigns')}>
                      Open campaigns
                    </Button>
                    <Button variant="ghost" className="!text-navy-200" onClick={() => navigate('/app/merchant/qr')}>
                      Counter QR
                    </Button>
                    <Button variant="ghost" className="!text-navy-200" onClick={() => { setStep(1); setResult(null); }}>
                      Make another
                    </Button>
                  </div>
                </>
              )}
            </div>
            <video
              src={result || previewUrl || undefined}
              className="w-full rounded-[1.75rem] bg-black aspect-[9/16] object-cover"
              controls
              playsInline
            />
          </section>
        )}

        <p className="text-xs text-navy-400 max-w-2xl">
          Local pipeline after WyattBlue/auto-editor (silence cuts) and faster-whisper-style word captions.
          Heavy GPU rendering can later swap in{' '}
          <a className="underline" href="https://github.com/WyattBlue/auto-editor" target="_blank" rel="noreferrer">auto-editor</a>
          {' '}and{' '}
          <a className="underline" href="https://github.com/SYSTRAN/faster-whisper" target="_blank" rel="noreferrer">faster-whisper</a>.
        </p>
      </div>
    </DashboardLayout>
  );
}

declare global {
  interface Window {
    SpeechRecognition?: new () => object;
    webkitSpeechRecognition?: new () => object;
  }
}
