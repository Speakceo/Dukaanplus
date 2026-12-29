# MINTO — Every visit brings you more

A complete, production-ready, multi-tenant customer loyalty, digital wallet, rewards, memberships, geofencing and customer engagement ecosystem.

## What is MINTO?

MINTO is one wallet for every business, every reward and every membership. The platform consists of five connected products:

1. **Public website** — marketing site with pricing, industries, how-it-works, partners and legal pages
2. **Customer wallet (PWA)** — mobile-first wallet for customers to collect loyalty cards, earn points, redeem rewards and manage privacy
3. **Merchant dashboard** — enterprise SaaS for businesses to run loyalty programmes, campaigns, geofencing and analytics
4. **Partner portal** — agency/reseller portal for lead management and commission tracking
5. **Super admin** — platform control centre for managing merchants, users, billing and system configuration

## Tech stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS with custom MINTO design system (navy #142B46, mint #65D6B0, gold, violet)
- **Icons**: lucide-react
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions, Realtime)
- **Database**: PostgreSQL with row-level security (RLS) on every table
- **Edge Functions**: Deno-based serverless functions for loyalty engine and QR verification

## Database

30+ tables with UUID identifiers, foreign keys, indexes, unique constraints and row-level security. Every business-owned record is tenant-scoped through `staff` membership checks in RLS policies.

### Key tables

- `profiles` — user accounts with roles (customer, merchant_owner, partner, admin)
- `merchants` — businesses (tenants)
- `branches`, `staff` — locations and staff with roles
- `loyalty_programs`, `loyalty_rules` — programme configuration
- `customer_merchants` — customer-merchant joins (loyalty cards)
- `wallets`, `ledger` — wallet balances and immutable transaction ledger
- `stamp_cards`, `rewards`, `redemptions` — stamp cards and reward redemption
- `coupons`, `campaigns`, `geofences`, `notifications` — engagement and location
- `subscriptions`, `invoices`, `plans` — SaaS billing
- `partners`, `partner_referrals`, `commissions` — partner programme
- `audit_events`, `support_tickets` — compliance and support

### Security functions (SECURITY DEFINER)

- `process_earn()` — atomically awards points with idempotency key to prevent double-spending
- `process_redeem()` — atomically deducts points and generates one-time redemption codes
- `verify_redemption()` — merchant staff verifies redemption codes (prevents reuse)

## Edge functions

- `loyalty-webhook` — authenticated endpoint for awarding points (calls `process_earn`)
- `qr-verify` — authenticated endpoint for verifying redemption codes (calls `verify_redemption`)

## Getting started

The dev server runs automatically. All Supabase environment variables are pre-configured.

### Sign up

1. Visit the site and click "Start free trial"
2. Choose your role: Business owner, Customer, or Partner
3. Complete the 3-step onboarding wizard (businesses)

### Demo flows

**Merchant flow:**
1. Sign up as "Business owner"
2. Complete onboarding (business details → programme setup → review)
3. Get your QR code from the QR codes page
4. Add rewards, create campaigns, set up geofences
5. Award points to customers via the transactions page

**Customer flow:**
1. Sign up as "Customer"
2. Search for businesses on the scan page
3. Join a merchant's programme
4. View loyalty cards, earn points, redeem rewards
5. Manage privacy and notification preferences

**Partner flow:**
1. Sign up as "Partner / Reseller"
2. Get your referral code automatically
3. Create leads, track them from lead to onboarded
4. View commissions (15% recurring)

**Admin flow:**
1. Sign up, then navigate to `/app/admin`
2. View all merchants, users, billing, audit logs and support tickets
3. Manage system configuration and plans

## Pricing

- Starter: ₹799/month
- Growth: ₹1,999/month
- Pro: ₹3,999/month
- Business: ₹7,999/month
- Enterprise: Custom

All plans available with monthly or annual billing (17% savings). 14-day free trial on all plans.

## Privacy & compliance

- DPDP Act-aware privacy practices
- Consent management for WhatsApp, email, push, SMS and location
- Data export and deletion rights
- Opt-in location services with revocable consent
- No personal location data sold or shared
- Transparent offer terms and expiry

## Integrations (setup required)

The following integrations require external credentials. Setup screens are provided in the merchant settings page:

- **Apple Wallet (PassKit)**: Requires Apple Developer account, PassKit certificate and identifier
- **Google Wallet API**: Requires Google Cloud service account and issuer approval
- **WhatsApp Business API**: Requires Meta Business account and phone number approval
- **Razorpay**: Requires Razorpay account and API keys for payment processing

These integrations are clearly labelled as "not configured" until credentials are added. The platform never simulates a successful wallet save or payment.

## Architecture notes

- Multi-tenant isolation enforced at the database level through RLS policies
- Every merchant record is scoped via `staff` table membership checks
- Customer data is only visible to the customer and the merchant's staff
- Partner data is only visible to the partner and admins
- All loyalty transactions go through SECURITY DEFINER functions for atomicity and idempotency
- The ledger is immutable — every earn, redeem, expire and adjustment is recorded

© 2026 MINTO Technologies Pvt. Ltd. Made in India.
