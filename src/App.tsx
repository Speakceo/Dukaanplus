import { lazy, Suspense, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useHashRoute, parseRoute } from '@/lib/router';
import { Spinner } from '@/components/ui/Feedback';
import { homePathForRole, isMerchantRole } from '@/lib/roles';

// Public site
import { PublicLayout } from '@/components/public/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { HowItWorksPage } from '@/pages/public/HowItWorksPage';
import { ForBusinessesPage } from '@/pages/public/ForBusinessesPage';
import { ForCustomersPage } from '@/pages/public/ForCustomersPage';
import { IndustriesPage } from '@/pages/public/IndustriesPage';
import { PricingPage } from '@/pages/public/PricingPage';
import { PartnersPage } from '@/pages/public/PartnersPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { HelpPage } from '@/pages/public/HelpPage';
import { PrivacyPage, TermsPage } from '@/pages/public/LegalPages';
import { QRDemoPage } from '@/pages/public/QRDemoPage';
import { JoinPage } from '@/pages/public/JoinPage';

// Auth
import { AuthPage } from '@/pages/auth/AuthPage';

// Customer wallet
import { WalletHomePage } from '@/pages/wallet/WalletHomePage';
import { WalletCardsPage } from '@/pages/wallet/WalletCardsPage';
import { CardDetailPage } from '@/pages/wallet/CardDetailPage';
import { ScanPage } from '@/pages/wallet/ScanPage';
import { NotificationsPage } from '@/pages/wallet/NotificationsPage';
import { SettingsPage } from '@/pages/wallet/SettingsPage';

// Merchant dashboard
import { MerchantDashboardPage } from '@/pages/merchant/MerchantDashboardPage';
import { MerchantOnboardingPage } from '@/pages/merchant/MerchantOnboardingPage';
import { MerchantCustomersPage } from '@/pages/merchant/MerchantCustomersPage';
import { MerchantLoyaltyPage } from '@/pages/merchant/MerchantLoyaltyPage';
import { MerchantRewardsPage } from '@/pages/merchant/MerchantRewardsPage';
import { MerchantQRPage } from '@/pages/merchant/MerchantQRPage';
import { MerchantCounterPage } from '@/pages/merchant/MerchantCounterPage';
import { MerchantTransactionsPage } from '@/pages/merchant/MerchantTransactionsPage';
import { MerchantFeedbackPage } from '@/pages/merchant/MerchantFeedbackPage';
import { MerchantCampaignsPage } from '@/pages/merchant/MerchantCampaignsPage';
import { MerchantGeofencingPage } from '@/pages/merchant/MerchantGeofencingPage';
import { MerchantAIPage } from '@/pages/merchant/MerchantAIPage';
import { MerchantBranchesPage } from '@/pages/merchant/MerchantBranchesPage';
import { MerchantBillingPage } from '@/pages/merchant/MerchantBillingPage';
import { MerchantSettingsPage } from '@/pages/merchant/MerchantSettingsPage';

// Partner portal
import { PartnerDashboardPage, PartnerLeadsPage, PartnerAccountsPage, PartnerCommissionsPage } from '@/pages/partner/PartnerPages';

// Super admin
import { AdminDashboardPage, AdminMerchantsPage, AdminUsersPage, AdminAuditPage, AdminTicketsPage, AdminBillingPage, AdminConfigPage } from '@/pages/admin/AdminPages';

const MerchantReelsPage = lazy(() =>
  import('@/pages/merchant/MerchantReelsPage').then((m) => ({ default: m.MerchantReelsPage })),
);

function ProtectedRoute({
  children,
  allow,
}: {
  children: React.ReactNode;
  allow?: Array<'merchant' | 'customer' | 'partner' | 'admin'>;
}) {
  const { user, profile, loading } = useAuth();
  const { navigate } = useHashRoute();
  const kind = profile ? (isMerchantRole(profile.role) ? 'merchant' : profile.role) : null;
  const denied = Boolean(allow && kind && !allow.includes(kind as 'merchant' | 'customer' | 'partner' | 'admin'));

  useEffect(() => {
    if (denied && profile) navigate(homePathForRole(profile.role));
  }, [denied, profile, navigate]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-navy-50"><Spinner /></div>;
  if (!user) return <AuthPage mode="signin" />;
  if (denied) return <div className="min-h-screen flex items-center justify-center bg-navy-50"><Spinner /></div>;
  return <>{children}</>;
}

function Router() {
  const { route } = useHashRoute();
  const { segments } = parseRoute(route);

  // Public website routes
  if (segments.length === 0) {
    return <PublicLayout><HomePage /></PublicLayout>;
  }

  if (segments[0] === 'how-it-works') return <PublicLayout><HowItWorksPage /></PublicLayout>;  if (segments[0] === 'businesses') return <PublicLayout><ForBusinessesPage /></PublicLayout>;
  if (segments[0] === 'customers') return <PublicLayout><ForCustomersPage /></PublicLayout>;
  if (segments[0] === 'industries') return <PublicLayout><IndustriesPage /></PublicLayout>;
  if (segments[0] === 'pricing') return <PublicLayout><PricingPage /></PublicLayout>;
  if (segments[0] === 'partners') return <PublicLayout><PartnersPage /></PublicLayout>;
  if (segments[0] === 'contact') return <PublicLayout><ContactPage /></PublicLayout>;
  if (segments[0] === 'help') return <PublicLayout><HelpPage /></PublicLayout>;
  if (segments[0] === 'privacy') return <PublicLayout><PrivacyPage /></PublicLayout>;
  if (segments[0] === 'terms') return <PublicLayout><TermsPage /></PublicLayout>;

  // Auth routes
  if (segments[0] === 'qr-demo') return <QRDemoPage />;
  if (segments[0] === 'join') return <JoinPage />;
  if (segments[0] === 'signin') return <AuthPage mode="signin" />;
  if (segments[0] === 'signup') return <AuthPage mode="signup" />;

  // App routes (protected)
  if (segments[0] === 'app') {
    // Customer wallet
    if (segments[1] === 'wallet') {
      return (
        <ProtectedRoute allow={['customer', 'merchant', 'admin']}>
          {segments.length === 2 ? <WalletHomePage /> :
           segments[2] === 'cards' ? <WalletCardsPage /> :
           segments[2] === 'card' && segments[3] ? <CardDetailPage cardId={segments[3]} /> :
           segments[2] === 'scan' ? <ScanPage /> :
           segments[2] === 'notifications' ? <NotificationsPage /> :
           segments[2] === 'settings' ? <SettingsPage /> :
           segments[2] === 'join' && segments[3] ? <ScanPage /> :
           <WalletHomePage />}
        </ProtectedRoute>
      );
    }

    // Merchant dashboard
    if (segments[1] === 'merchant') {
      return (
        <ProtectedRoute allow={['merchant', 'admin']}>
          {segments.length === 2 ? <MerchantDashboardPage /> :
           segments[2] === 'onboarding' ? <MerchantOnboardingPage /> :
           segments[2] === 'customers' ? <MerchantCustomersPage /> :
           segments[2] === 'loyalty' ? <MerchantLoyaltyPage /> :
           segments[2] === 'rewards' ? <MerchantRewardsPage /> :
           segments[2] === 'qr' ? <MerchantQRPage /> :
           segments[2] === 'counter' ? <MerchantCounterPage /> :
           segments[2] === 'feedback' ? <MerchantFeedbackPage /> :
           segments[2] === 'campaigns' ? <MerchantCampaignsPage /> :
           segments[2] === 'geofencing' ? <MerchantGeofencingPage /> :
           segments[2] === 'ai' ? <MerchantAIPage /> :
           segments[2] === 'reels' ? <Suspense fallback={<Spinner className="py-20" />}><MerchantReelsPage /></Suspense> :
           segments[2] === 'branches' ? <MerchantBranchesPage /> :
           segments[2] === 'billing' ? <MerchantBillingPage /> :
           segments[2] === 'settings' ? <MerchantSettingsPage /> :
           <MerchantDashboardPage />}
        </ProtectedRoute>
      );
    }

    // Partner portal
    if (segments[1] === 'partner') {
      return (
        <ProtectedRoute allow={['partner', 'admin']}>
          {segments.length === 2 ? <PartnerDashboardPage /> :
           segments[2] === 'leads' ? <PartnerLeadsPage /> :
           segments[2] === 'accounts' ? <PartnerAccountsPage /> :
           segments[2] === 'commissions' ? <PartnerCommissionsPage /> :
           <PartnerDashboardPage />}
        </ProtectedRoute>
      );
    }

    // Super admin
    if (segments[1] === 'admin') {
      return (
        <ProtectedRoute allow={['admin']}>
          {segments.length === 2 ? <AdminDashboardPage /> :
           segments[2] === 'merchants' ? <AdminMerchantsPage /> :
           segments[2] === 'users' ? <AdminUsersPage /> :
           segments[2] === 'billing' ? <AdminBillingPage /> :
           segments[2] === 'audit' ? <AdminAuditPage /> :
           segments[2] === 'tickets' ? <AdminTicketsPage /> :
           segments[2] === 'config' ? <AdminConfigPage /> :
           <AdminDashboardPage />}
        </ProtectedRoute>
      );
    }
  }

  // Fallback
  return <PublicLayout><HomePage /></PublicLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
