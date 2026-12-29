/*
# MINTO Core Schema — Tables only (Part 1)

Creates all foundational tables for the MINTO multi-tenant loyalty ecosystem.
Policies are added in Part 2 so cross-table policy references resolve.

Tables: profiles, merchants, branches, staff, loyalty_programs, loyalty_rules,
memberships, customer_merchants, wallets, ledger, stamp_cards, rewards,
redemptions, coupons, coupon_issues, campaigns, geofences, geofence_events,
notifications, consent_records, referrals, transactions, plans, subscriptions,
invoices, partners, partner_referrals, commissions, audit_events, support_tickets.
*/

-- ========== profiles ==========
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','merchant_owner','merchant_staff','partner','admin')),
  avatar_url text,
  date_of_birth date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- ========== merchants ==========
CREATE TABLE IF NOT EXISTS merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  tagline text,
  description text,
  industry text NOT NULL DEFAULT 'restaurant',
  logo_url text,
  brand_color text DEFAULT '#65D6B0',
  website text,
  email text,
  phone text,
  status text NOT NULL DEFAULT 'trial' CHECK (status IN ('trial','active','suspended','cancelled')),
  partner_id uuid,
  plan_id text DEFAULT 'starter',
  trial_ends_at timestamptz,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;

-- ========== branches ==========
CREATE TABLE IF NOT EXISTS branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text,
  city text,
  state text,
  country text DEFAULT 'India',
  latitude numeric(10,7),
  longitude numeric(10,7),
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

-- ========== staff ==========
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner','manager','staff')),
  invited_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz
);
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

-- ========== loyalty_programs ==========
CREATE TABLE IF NOT EXISTS loyalty_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Default Programme',
  type text NOT NULL DEFAULT 'points' CHECK (type IN ('points','stamps','visit','tiered','hybrid')),
  points_per_rupee numeric(10,2) NOT NULL DEFAULT 1,
  points_label text DEFAULT 'points',
  stamp_goal int NOT NULL DEFAULT 10,
  stamp_reward text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE loyalty_programs ENABLE ROW LEVEL SECURITY;

-- ========== loyalty_rules ==========
CREATE TABLE IF NOT EXISTS loyalty_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES loyalty_programs(id) ON DELETE CASCADE,
  name text NOT NULL,
  rule_type text NOT NULL CHECK (rule_type IN ('earn_points','earn_stamp','earn_visit','redeem','tier_upgrade','expiry','min_spend')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE loyalty_rules ENABLE ROW LEVEL SECURITY;

-- ========== memberships ==========
CREATE TABLE IF NOT EXISTS memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  tier text NOT NULL DEFAULT 'standard' CHECK (tier IN ('standard','silver','gold','platinum','vip')),
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb,
  fee numeric(10,2) NOT NULL DEFAULT 0,
  duration_months int NOT NULL DEFAULT 12,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;

-- ========== customer_merchants ==========
CREATE TABLE IF NOT EXISTS customer_merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  membership_id uuid REFERENCES memberships(id),
  tier text DEFAULT 'standard',
  total_visits int NOT NULL DEFAULT 0,
  total_spent numeric(12,2) NOT NULL DEFAULT 0,
  last_visit_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(merchant_id, user_id)
);
ALTER TABLE customer_merchants ENABLE ROW LEVEL SECURITY;

-- ========== wallets ==========
CREATE TABLE IF NOT EXISTS wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_merchant_id uuid NOT NULL UNIQUE REFERENCES customer_merchants(id) ON DELETE CASCADE,
  balance int NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_earned int NOT NULL DEFAULT 0,
  lifetime_redeemed int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

-- ========== ledger ==========
CREATE TABLE IF NOT EXISTS ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  customer_merchant_id uuid NOT NULL REFERENCES customer_merchants(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  entry_type text NOT NULL CHECK (entry_type IN ('earn','redeem','expire','adjust','reverse','bonus')),
  points int NOT NULL,
  balance_after int NOT NULL,
  reason text,
  transaction_id uuid,
  staff_id uuid,
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ledger ENABLE ROW LEVEL SECURITY;

-- ========== stamp_cards ==========
CREATE TABLE IF NOT EXISTS stamp_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_merchant_id uuid NOT NULL REFERENCES customer_merchants(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  program_id uuid REFERENCES loyalty_programs(id),
  stamps_earned int NOT NULL DEFAULT 0,
  stamps_redeemed int NOT NULL DEFAULT 0,
  goal int NOT NULL DEFAULT 10,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stamp_cards ENABLE ROW LEVEL SECURITY;

-- ========== rewards ==========
CREATE TABLE IF NOT EXISTS rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  points_cost int NOT NULL DEFAULT 0,
  stamp_cost int NOT NULL DEFAULT 0,
  type text NOT NULL DEFAULT 'discount' CHECK (type IN ('discount','free_item','cashback','voucher','experience','upgrade')),
  value text,
  min_tier text DEFAULT 'standard',
  quantity int,
  quantity_used int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;

-- ========== redemptions ==========
CREATE TABLE IF NOT EXISTS redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id uuid REFERENCES rewards(id),
  customer_merchant_id uuid NOT NULL REFERENCES customer_merchants(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  points_spent int NOT NULL DEFAULT 0,
  stamps_spent int NOT NULL DEFAULT 0,
  code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','used','expired','cancelled')),
  verified_by uuid,
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE redemptions ENABLE ROW LEVEL SECURITY;

-- ========== coupons ==========
CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  discount_type text NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent','fixed','item')),
  discount_value numeric(10,2) NOT NULL DEFAULT 0,
  min_spend numeric(10,2) DEFAULT 0,
  max_uses int,
  uses int NOT NULL DEFAULT 0,
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

-- ========== coupon_issues ==========
CREATE TABLE IF NOT EXISTS coupon_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','used','expired')),
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE coupon_issues ENABLE ROW LEVEL SECURITY;

-- ========== campaigns ==========
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'whatsapp' CHECK (type IN ('whatsapp','email','push','sms','birthday','welcome','winback','anniversary','feedback')),
  channel text NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp','email','push','sms')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','running','paused','completed','cancelled')),
  message text,
  audience_filter jsonb NOT NULL DEFAULT '{}'::jsonb,
  scheduled_at timestamptz,
  sent_count int NOT NULL DEFAULT 0,
  delivered_count int NOT NULL DEFAULT 0,
  opened_count int NOT NULL DEFAULT 0,
  responded_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

-- ========== geofences ==========
CREATE TABLE IF NOT EXISTS geofences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES branches(id) ON DELETE CASCADE,
  name text NOT NULL,
  latitude numeric(10,7) NOT NULL,
  longitude numeric(10,7) NOT NULL,
  radius_m int NOT NULL DEFAULT 500,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  message text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE geofences ENABLE ROW LEVEL SECURITY;

-- ========== geofence_events ==========
CREATE TABLE IF NOT EXISTS geofence_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  geofence_id uuid NOT NULL REFERENCES geofences(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('enter','exit','dwell')),
  simulated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE geofence_events ENABLE ROW LEVEL SECURITY;

-- ========== notifications ==========
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES merchants(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info','reward','points','campaign','system','geofence')),
  is_read boolean NOT NULL DEFAULT false,
  data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ========== consent_records ==========
CREATE TABLE IF NOT EXISTS consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES merchants(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('whatsapp','email','push','sms','location')),
  granted boolean NOT NULL DEFAULT true,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

-- ========== referrals ==========
CREATE TABLE IF NOT EXISTS referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  referrer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  reward_points int NOT NULL DEFAULT 50,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','rewarded')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- ========== transactions ==========
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES branches(id) ON DELETE SET NULL,
  customer_merchant_id uuid REFERENCES customer_merchants(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  type text NOT NULL DEFAULT 'purchase' CHECK (type IN ('purchase','visit','manual','adjustment','redemption')),
  points_earned int NOT NULL DEFAULT 0,
  stamps_earned int NOT NULL DEFAULT 0,
  staff_id uuid,
  idempotency_key text UNIQUE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- ========== plans ==========
CREATE TABLE IF NOT EXISTS plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_monthly int NOT NULL,
  price_annual int NOT NULL,
  max_branches int NOT NULL DEFAULT 1,
  max_customers int NOT NULL DEFAULT 500,
  max_campaigns int NOT NULL DEFAULT 5,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0
);
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;

-- ========== subscriptions ==========
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL UNIQUE REFERENCES merchants(id) ON DELETE CASCADE,
  plan_id text NOT NULL REFERENCES plans(id),
  billing_cycle text NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly','annual')),
  status text NOT NULL DEFAULT 'trial' CHECK (status IN ('trial','active','past_due','cancelled','suspended')),
  started_at timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- ========== invoices ==========
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES subscriptions(id) ON DELETE SET NULL,
  amount int NOT NULL,
  gst int NOT NULL DEFAULT 0,
  total int NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  invoice_number text UNIQUE NOT NULL,
  due_date timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- ========== partners ==========
CREATE TABLE IF NOT EXISTS partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_name text NOT NULL,
  referral_code text NOT NULL UNIQUE,
  commission_rate numeric(5,2) NOT NULL DEFAULT 15,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','terminated')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;

-- ========== partner_referrals ==========
CREATE TABLE IF NOT EXISTS partner_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES merchants(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  contact_name text,
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'lead' CHECK (status IN ('lead','contacted','demo','onboarded','rejected')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE partner_referrals ENABLE ROW LEVEL SECURITY;

-- ========== commissions ==========
CREATE TABLE IF NOT EXISTS commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES merchants(id) ON DELETE SET NULL,
  referral_id uuid REFERENCES partner_referrals(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL,
  type text NOT NULL DEFAULT 'recurring' CHECK (type IN ('signup','recurring','bonus')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','forfeited')),
  period text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE commissions ENABLE ROW LEVEL SECURITY;

-- ========== audit_events ==========
CREATE TABLE IF NOT EXISTS audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  merchant_id uuid REFERENCES merchants(id) ON DELETE CASCADE,
  action text NOT NULL,
  entity text,
  entity_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;

-- ========== support_tickets ==========
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES merchants(id) ON DELETE CASCADE,
  subject text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- ========== indexes ==========
CREATE INDEX IF NOT EXISTS idx_branches_merchant ON branches(merchant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_merchant_user ON staff(merchant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_lp_merchant ON loyalty_programs(merchant_id);
CREATE INDEX IF NOT EXISTS idx_lr_program ON loyalty_rules(program_id);
CREATE INDEX IF NOT EXISTS idx_memberships_merchant ON memberships(merchant_id);
CREATE INDEX IF NOT EXISTS idx_cm_merchant ON customer_merchants(merchant_id);
CREATE INDEX IF NOT EXISTS idx_cm_user ON customer_merchants(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_wallet ON ledger(wallet_id);
CREATE INDEX IF NOT EXISTS idx_ledger_merchant ON ledger(merchant_id);
CREATE INDEX IF NOT EXISTS idx_ledger_cm ON ledger(customer_merchant_id);
CREATE INDEX IF NOT EXISTS idx_sc_cm ON stamp_cards(customer_merchant_id);
CREATE INDEX IF NOT EXISTS idx_sc_merchant ON stamp_cards(merchant_id);
CREATE INDEX IF NOT EXISTS idx_rewards_merchant ON rewards(merchant_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_merchant ON redemptions(merchant_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_cm ON redemptions(customer_merchant_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_code ON redemptions(code);
CREATE INDEX IF NOT EXISTS idx_coupons_merchant ON coupons(merchant_id);
CREATE INDEX IF NOT EXISTS idx_ci_user ON coupon_issues(user_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_merchant ON campaigns(merchant_id);
CREATE INDEX IF NOT EXISTS idx_geofences_merchant ON geofences(merchant_id);
CREATE INDEX IF NOT EXISTS idx_ge_merchant ON geofence_events(merchant_id);
CREATE INDEX IF NOT EXISTS idx_ge_user ON geofence_events(user_id);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_consent_user ON consent_records(user_id);
CREATE INDEX IF NOT EXISTS idx_referrals_merchant ON referrals(merchant_id);
CREATE INDEX IF NOT EXISTS idx_txn_merchant ON transactions(merchant_id);
CREATE INDEX IF NOT EXISTS idx_txn_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_txn_cm ON transactions(customer_merchant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_merchant ON invoices(merchant_id);
CREATE INDEX IF NOT EXISTS idx_pr_partner ON partner_referrals(partner_id);
CREATE INDEX IF NOT EXISTS idx_comm_partner ON commissions(partner_id);
CREATE INDEX IF NOT EXISTS idx_audit_merchant ON audit_events(merchant_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_events(actor_id);
CREATE INDEX IF NOT EXISTS idx_st_user ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_st_merchant ON support_tickets(merchant_id);