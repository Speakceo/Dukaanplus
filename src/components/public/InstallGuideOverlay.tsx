import { CheckCircle2, PlusSquare, Share, MoreVertical } from 'lucide-react';
import { installSteps } from '@/lib/walletPass';
import type { WalletPlatform } from '@/lib/walletPass';

function StepIcon({ platform, index }: { platform: WalletPlatform; index: number }) {
  if (platform === 'ios') {
    const icons = [Share, PlusSquare, CheckCircle2];
    const Icon = icons[index] ?? CheckCircle2;
    return <Icon className="w-4 h-4 text-mint-600" />;
  }
  const icons = [MoreVertical, PlusSquare, CheckCircle2];
  const Icon = icons[index] ?? CheckCircle2;
  return <Icon className="w-4 h-4 text-mint-600" />;
}

/**
 * Full-screen result overlay for the home-screen install flow.
 * - result === 'pwa-installed': success confirmation
 * - result starts with 'pwa-guide': numbered install steps for the platform
 */
export function InstallGuideOverlay({
  result,
  platform,
  merchantName,
  accent,
  onClose,
}: {
  result: string;
  platform: WalletPlatform;
  merchantName: string;
  accent: string;
  onClose: () => void;
}) {
  const installed = result === 'pwa-installed';
  const steps = installSteps(platform);

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6 animate-fade-in" onClick={onClose}>
      <div className="w-full sm:max-w-sm animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="rounded-3xl overflow-hidden shadow-navy-lg">
          <div className="px-6 py-5" style={{ background: `linear-gradient(135deg, ${accent}, #45C49D)` }}>
            <p className="text-xs font-bold text-navy-800 tracking-widest uppercase">{merchantName}</p>
            <p className="mt-2 text-2xl font-extrabold text-navy-900">
              {installed ? 'Card added to home screen' : 'Add the card to your home screen'}
            </p>
            <p className="text-sm text-navy-800/80 mt-0.5">
              {installed ? 'It opens full-screen like an app — balance always live.' : 'Takes 3 taps. One time only.'}
            </p>
          </div>
          <div className="bg-white px-6 py-5">
            {installed ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-mint-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-navy-800">Look for the DUKAAN+ icon on your home screen</p>
                  <p className="text-xs text-navy-400">Tap it any time — your balance updates live.</p>
                </div>
              </div>
            ) : (
              <ol className="space-y-3">
                {steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-mint-50 border border-mint-100 flex items-center justify-center flex-shrink-0">
                      <StepIcon platform={platform} index={i} />
                    </div>
                    <div className="pt-1">
                      <p className="text-[10px] font-bold text-mint-600 tracking-wide">STEP {i + 1}</p>
                      <p className="text-sm text-navy-700 leading-snug">{step}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
        <button onClick={onClose} className="mt-4 btn-secondary w-full">{installed ? 'Open my card' : 'Got it'}</button>
      </div>
    </div>
  );
}
