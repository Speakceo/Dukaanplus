/**
 * Browser reel pipeline inspired by:
 * - WyattBlue/auto-editor (silence / dead-air cuts)
 * - SYSTRAN/faster-whisper (word-level captions)
 * - talking-head 9:16 reframe used by LocalCutVideo / autoedit / reelforge
 *
 * Runs fully in the browser (Web Audio + Canvas + MediaRecorder).
 * A production GPU path can swap this for faster-whisper + ffmpeg.
 */

export type KeepRange = { start: number; end: number };

export function detectKeepRanges(
  samples: Float32Array,
  sampleRate: number,
  opts?: { threshold?: number; minSilence?: number; pad?: number },
): KeepRange[] {
  const threshold = opts?.threshold ?? 0.018;
  const minSilence = opts?.minSilence ?? 0.32;
  const pad = opts?.pad ?? 0.08;
  const hop = Math.max(1, Math.floor(sampleRate * 0.02));
  const win = Math.max(hop, Math.floor(sampleRate * 0.04));
  const voiced: boolean[] = [];

  for (let i = 0; i < samples.length; i += hop) {
    let sum = 0;
    const end = Math.min(samples.length, i + win);
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    voiced.push(Math.sqrt(sum / (end - i)) >= threshold);
  }

  const duration = samples.length / sampleRate;
  const ranges: KeepRange[] = [];
  let t = 0;
  let keepStart: number | null = null;
  let silenceRun = 0;

  const flush = (end: number) => {
    if (keepStart === null) return;
    const start = Math.max(0, keepStart - pad);
    const stop = Math.min(duration, end + pad);
    if (stop - start > 0.12) ranges.push({ start, end: stop });
    keepStart = null;
  };

  voiced.forEach((isVoiced, idx) => {
    t = (idx * hop) / sampleRate;
    if (isVoiced) {
      silenceRun = 0;
      if (keepStart === null) keepStart = t;
    } else {
      silenceRun += hop / sampleRate;
      if (keepStart !== null && silenceRun >= minSilence) {
        flush(t - silenceRun);
      }
    }
  });
  flush(duration);

  return mergeRanges(ranges.length ? ranges : [{ start: 0, end: duration }]);
}

function mergeRanges(ranges: KeepRange[]): KeepRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const out: KeepRange[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end + 0.04) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function keptDuration(ranges: KeepRange[]): number {
  return ranges.reduce((s, r) => s + (r.end - r.start), 0);
}

export async function decodeAudioFromFile(file: Blob): Promise<{ buffer: AudioBuffer; ctx: AudioContext }> {
  const ctx = new AudioContext();
  const raw = await file.arrayBuffer();
  const buffer = await ctx.decodeAudioData(raw.slice(0));
  return { buffer, ctx };
}

export function mixToMono(buffer: AudioBuffer): Float32Array {
  const len = buffer.length;
  const out = new Float32Array(len);
  const n = buffer.numberOfChannels;
  for (let c = 0; c < n; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] += ch[i] / n;
  }
  return out;
}

export function sourceTimeForKept(keptTime: number, ranges: KeepRange[]): number {
  let acc = 0;
  for (const r of ranges) {
    const d = r.end - r.start;
    if (keptTime <= acc + d) return r.start + (keptTime - acc);
    acc += d;
  }
  const last = ranges[ranges.length - 1];
  return last.end;
}

export interface CaptionWord {
  text: string;
  at: number;
}

export function wordsFromTranscript(text: string, duration: number): CaptionWord[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const step = duration / tokens.length;
  return tokens.map((text, i) => ({ text, at: i * step }));
}

export function captionAt(words: CaptionWord[], t: number): { line: string; active: string } {
  if (!words.length) return { line: '', active: '' };
  const idx = Math.max(0, words.findIndex((w, i) => t < (words[i + 1]?.at ?? Infinity)));
  const start = Math.max(0, idx - 2);
  const slice = words.slice(start, idx + 1);
  return { line: slice.map((w) => w.text).join(' '), active: words[idx]?.text ?? '' };
}

export function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function seekVideo(video: HTMLVideoElement, time: number) {
  return new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = Math.min(Math.max(0, time), Math.max(0, video.duration - 0.04));
  });
}

function stitchKeepAudio(buffer: AudioBuffer, ranges: KeepRange[]): AudioBuffer {
  const rate = buffer.sampleRate;
  const channels = buffer.numberOfChannels;
  const length = Math.max(1, Math.floor(keptDuration(ranges) * rate));
  const ctx = new AudioContext();
  const out = ctx.createBuffer(channels, length, rate);
  void ctx.close();
  for (let c = 0; c < channels; c++) {
    const src = buffer.getChannelData(c);
    const dest = out.getChannelData(c);
    let w = 0;
    for (const r of ranges) {
      const a = Math.floor(r.start * rate);
      const b = Math.min(src.length, Math.floor(r.end * rate));
      dest.set(src.subarray(a, b), w);
      w += b - a;
    }
  }
  return out;
}

export async function renderVerticalReel(opts: {
  file: Blob;
  audio: AudioBuffer | null;
  ranges: KeepRange[];
  words: CaptionWord[];
  photos: HTMLImageElement[];
  logo: HTMLImageElement | null;
  shopName: string;
  offer: string;
  style: 'shop' | 'founder';
  music: boolean;
  onProgress: (label: string, pct: number) => void;
}): Promise<Blob> {
  const W = 540;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const total = Math.max(0.8, keptDuration(opts.ranges));
  const fps = 18;

  const url = URL.createObjectURL(opts.file);
  const video = document.createElement('video');
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error('Could not read that clip'));
  });

  const canvasStream = canvas.captureStream(fps);
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  if (opts.audio) {
    const stitched = stitchKeepAudio(opts.audio, opts.ranges);
    const src = audioCtx.createBufferSource();
    src.buffer = stitched;
    const gain = audioCtx.createGain();
    gain.gain.value = 1;
    src.connect(gain);
    gain.connect(dest);
    src.start();
  }
  if (opts.music) {
    const osc = audioCtx.createOscillator();
    const mg = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 196;
    mg.gain.value = 0.025;
    osc.connect(mg);
    mg.connect(dest);
    osc.start();
    setTimeout(() => { try { osc.stop(); } catch { /* ended */ } }, total * 1000 + 800);
  }

  const audioTrack = dest.stream.getAudioTracks()[0];
  const mixed = new MediaStream(
    audioTrack ? [canvasStream.getVideoTracks()[0], audioTrack] : canvasStream.getVideoTracks(),
  );

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
    ? 'video/webm;codecs=vp8,opus'
    : 'video/webm';
  const chunks: Blob[] = [];
  const rec = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: 2_400_000 });
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
  });

  rec.start(120);
  await audioCtx.resume();
  const started = performance.now();

  await new Promise<void>((resolve) => {
    const tick = async () => {
      const elapsed = (performance.now() - started) / 1000;
      if (elapsed >= total) {
        drawEndCard(ctx, W, H, opts);
        opts.onProgress('End card', 100);
        resolve();
        return;
      }
      const srcT = sourceTimeForKept(elapsed, opts.ranges);
      if (Math.abs(video.currentTime - srcT) > 0.12) {
        await seekVideo(video, srcT);
      }
      drawFrame(ctx, W, H, { ...opts, video }, elapsed, total, srcT);
      opts.onProgress('Cutting pauses · adding captions', Math.min(99, Math.round((elapsed / total) * 100)));
      requestAnimationFrame(() => { void tick(); });
    };
    void tick();
  });

  await wait(900);
  rec.stop();
  video.pause();
  URL.revokeObjectURL(url);
  const blob = await stopped;
  await audioCtx.close();
  return blob;
}

function coverVideo(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, W: number, H: number) {
  const vw = video.videoWidth || 16;
  const vh = video.videoHeight || 9;
  const scale = Math.max(W / vw, H / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  opts: {
    video: HTMLVideoElement;
    photos: HTMLImageElement[];
    shopName: string;
    offer: string;
    style: 'shop' | 'founder';
    words: CaptionWord[];
  },
  keptT: number,
  total: number,
  _srcT: number,
) {
  ctx.fillStyle = '#1C1612';
  ctx.fillRect(0, 0, W, H);
  coverVideo(ctx, opts.video, W, H);

  const veil = ctx.createLinearGradient(0, H * 0.45, 0, H);
  veil.addColorStop(0, 'rgba(18,14,11,0)');
  veil.addColorStop(1, 'rgba(18,14,11,0.72)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);

  if (opts.style === 'shop' && opts.offer) {
    roundRect(ctx, 72, 120, W - 144, 160, 28);
    ctx.fillStyle = 'rgba(244,239,230,0.94)';
    ctx.fill();
    ctx.fillStyle = '#1C1612';
    ctx.font = '700 42px Sora, sans-serif';
    ctx.fillText(opts.shopName.toUpperCase(), 104, 180);
    ctx.font = 'italic 52px "Young Serif", Georgia, serif';
    ctx.fillText(truncate(opts.offer, 28), 104, 244);
  }

  if (opts.photos.length) {
    const slot = Math.min(opts.photos.length - 1, Math.floor((keptT / Math.max(total, 0.1)) * opts.photos.length));
    const img = opts.photos[slot];
    const iw = 420;
    const ih = 420;
    ctx.save();
    roundRect(ctx, W - iw - 72, 320, iw, ih, 36);
    ctx.clip();
    ctx.drawImage(img, W - iw - 72, 320, iw, ih);
    ctx.restore();
  }

  const cap = captionAt(opts.words, keptT);
  if (cap.line) {
    ctx.textAlign = 'center';
    ctx.font = opts.style === 'founder' ? '800 72px Sora, sans-serif' : '700 58px Sora, sans-serif';
    const parts = cap.line.split(' ');
    const y = H - 280;
    let x = W / 2;
    const widths = parts.map((p) => ctx.measureText(p + ' ').width);
    const totalW = widths.reduce((a, b) => a + b, 0);
    x = W / 2 - totalW / 2;
    parts.forEach((p, i) => {
      ctx.fillStyle = p.replace(/[^\w]/g, '').toLowerCase() === cap.active.replace(/[^\w]/g, '').toLowerCase()
        ? '#F4EFE6'
        : 'rgba(244,239,230,0.55)';
      ctx.fillText(p, x + widths[i] / 2, y);
      x += widths[i];
    });
    ctx.textAlign = 'left';
  }
}

function drawEndCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  opts: { shopName: string; logo: HTMLImageElement | null },
) {
  ctx.fillStyle = '#1C1612';
  ctx.fillRect(0, 0, W, H);
  if (opts.logo) {
    const s = 220;
    ctx.drawImage(opts.logo, (W - s) / 2, H / 2 - 220, s, s);
  }
  ctx.fillStyle = '#F4EFE6';
  ctx.textAlign = 'center';
  ctx.font = 'italic 72px "Young Serif", Georgia, serif';
  ctx.fillText(opts.shopName, W / 2, H / 2 + 80);
  ctx.font = '500 32px Sora, sans-serif';
  ctx.fillStyle = '#3D9B72';
  ctx.fillText('Scan. Collect. Come back.', W / 2, H / 2 + 140);
  ctx.textAlign = 'left';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
