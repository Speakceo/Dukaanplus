import type { UserRole } from '@/lib/types';

export function homePathForRole(role: UserRole | string | null | undefined): string {
  switch (role) {
    case 'customer':
      return '/app/wallet';
    case 'partner':
      return '/app/partner';
    case 'admin':
      return '/app/admin';
    case 'merchant_staff':
    case 'merchant_owner':
    default:
      return '/app/merchant';
  }
}

export function isMerchantRole(role: UserRole | string | null | undefined): boolean {
  return role === 'merchant_owner' || role === 'merchant_staff';
}

export function areaForPath(path: string): 'merchant' | 'wallet' | 'partner' | 'admin' | 'public' {
  if (path.startsWith('/app/merchant')) return 'merchant';
  if (path.startsWith('/app/wallet')) return 'wallet';
  if (path.startsWith('/app/partner')) return 'partner';
  if (path.startsWith('/app/admin')) return 'admin';
  return 'public';
}
