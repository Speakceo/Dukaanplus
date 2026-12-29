import { supabase } from '@/lib/supabase';

export type WalletPlatform = 'ios' | 'android' | 'desktop';

export function detectPlatform(): WalletPlatform {
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

export interface SaveResult {
  ok: boolean;
  /**
   * 'pwa-installed'  — one-tap native install prompt accepted (Android/Chrome)
   * 'pwa-guide-ios'  — iOS: show the 3-step visual guide overlay (Safari allows
   *                    no programmatic home-screen install; this is Apple policy)
   * 'pwa-guide-android' — Android browser without the native prompt
   * 'pwa-guide-desktop' — desktop preview
   * other text — an error message
   */
  message: string;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredInstallPrompt: InstallPromptEvent | null = null;

// Capture the browser's native install prompt as early as possible
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as InstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
  });
}

async function ensureDemoSession(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return session.user.id;
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'demo@minto.app',
    password: 'MintoDemo!2026',
  });
  if (error || !data.session) return null;
  return data.session.user.id;
}

/**
 * Adds the loyalty card to the phone's home screen as a web app.
 *
 * 1. Records the save in the database (powers the merchant's customers list).
 * 2. Fires the browser's native one-tap install prompt where available
 *    (Android Chrome, Edge, Samsung Internet) — one tap, zero extra steps.
 * 3. On iOS, Safari does not allow a website to add to the home screen
 *    programmatically (Apple policy) — returns a guide signal so the UI
 *    can walk the customer through Share → Add to Home Screen.
 */
export async function saveWalletPass(
  merchantId: string,
  _merchantName: string,
  platform: WalletPlatform
): Promise<SaveResult> {
  try {
    const userId = await ensureDemoSession();
    if (!userId) return { ok: false, message: 'Sign in first' };

    const { error } = await supabase.from('wallet_passes').insert({
      user_id: userId,
      merchant_id: merchantId,
      platform: 'pwa',
      pass_type: 'loyalty',
    });
    if (error && (error as { code?: string }).code !== '23505') {
      return { ok: false, message: 'Could not record the save' };
    }

    // Native one-tap install — the customer only taps our button, then Install
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      return choice.outcome === 'accepted'
        ? { ok: true, message: 'pwa-installed' }
        : { ok: false, message: 'Install dismissed' };
    }

    if (platform === 'ios') return { ok: true, message: 'pwa-guide-ios' };
    if (platform === 'android') return { ok: true, message: 'pwa-guide-android' };
    return { ok: true, message: 'pwa-guide-desktop' };
  } catch {
    return { ok: false, message: 'Could not record the save' };
  }
}

/** Returns the platform's home-screen install steps for guide overlays. */
export function installSteps(platform: WalletPlatform): string[] {
  if (platform === 'ios') {
    return [
      'Tap the Share button (the square with an arrow) at the bottom of Safari',
      'Scroll down and tap "Add to Home Screen"',
      'Tap "Add" — the Brew & Co card appears on your home screen',
    ];
  }
  return [
    'Open the browser menu (the ⋮ button at the top right)',
    'Tap "Add to Home screen"',
    'Tap "Install" — the card appears on your home screen',
  ];
}
