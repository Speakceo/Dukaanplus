import { supabase } from './supabase';

export function merchantJoinPath(merchantId: string) {
  return `/join?merchant=${encodeURIComponent(merchantId)}`;
}

export function merchantJoinUrl(merchantId: string) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  return `${origin}${path}#${merchantJoinPath(merchantId)}`;
}

export const LIVE_SCAN_PREFIX = 'DUKAAN+LIVE:';

export function liveScanPayload(nonce: string) {
  return `${LIVE_SCAN_PREFIX}${nonce}`;
}

/** Live counter QR. Static / photographed codes return null. */
export function parseLiveScanNonce(raw: string): string | null {
  const value = raw.trim();
  if (!value.startsWith(LIVE_SCAN_PREFIX)) return null;
  const nonce = value.slice(LIVE_SCAN_PREFIX.length).trim();
  return nonce || null;
}

export function customerScanPayload(userId: string, merchantId: string) {
  return `DUKAAN+:${userId}:${merchantId}`;
}

/** Member QR: DUKAAN+:userId:merchantId */
export function parseCustomerScanPayload(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.startsWith(LIVE_SCAN_PREFIX) || value.startsWith('DUKAAN+_JOIN:')) return null;
  if (value.startsWith('DUKAAN+:')) {
    const parts = value.split(':');
    return parts[1] || null;
  }
  return null;
}

export function isMissingRpc(message: string | undefined) {
  if (!message) return false;
  return /could not find the function|schema cache|does not exist/i.test(message);
}

export function parseJoinPayload(raw: string): string | null {
  const t = raw.trim();
  const token = t.match(/DUKAAN\+_JOIN:([0-9a-f-]{36})/i);
  if (token) return token[1];
  try {
    const u = new URL(t, typeof window !== 'undefined' ? window.location.origin : 'https://dukaanplus.in');
    const hash = u.hash.replace(/^#/, '');
    const qs = hash.includes('?') ? hash.split('?')[1] : u.search.replace(/^\?/, '');
    const merchant = new URLSearchParams(qs).get('merchant');
    if (merchant) return merchant;
    const segs = hash.split('?')[0].split('/').filter(Boolean);
    if (segs[0] === 'join' && segs[1]) return segs[1];
  } catch {
    /* ignore */
  }
  return null;
}

export async function enrollInMerchant(merchantId: string, userId: string) {
  const { data: existing, error: existingError } = await supabase
    .from('customer_merchants')
    .select('id, tier')
    .eq('merchant_id', merchantId)
    .eq('user_id', userId)
    .maybeSingle();
  if (existingError) return { id: null as string | null, error: existingError.message, already: false };
  if (existing) return { id: (existing as { id: string }).id, error: null, already: true };

  const { data, error } = await supabase
    .from('customer_merchants')
    .insert({ merchant_id: merchantId, user_id: userId })
    .select('id')
    .single();
  if (error) return { id: null as string | null, error: error.message, already: false };
  return { id: (data as { id: string }).id, error: null, already: false };
}
