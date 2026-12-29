export type UserRole = 'customer' | 'merchant_owner' | 'merchant_staff' | 'partner' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  date_of_birth: string | null;
  created_at: string;
}

export interface Merchant {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  industry: string;
  logo_url: string | null;
  brand_color: string;
  website: string | null;
  email: string | null;
  phone: string | null;
  status: 'trial' | 'active' | 'suspended' | 'cancelled';
  partner_id: string | null;
  plan_id: string;
  trial_ends_at: string | null;
  settings: Record<string, unknown>;
  review_url?: string | null;
  review_link_disabled?: boolean;
  feedback_reward_stamps?: number;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  merchant_id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Staff {
  id: string;
  merchant_id: string;
  user_id: string;
  role: 'owner' | 'manager' | 'staff';
  invited_at: string;
  accepted_at: string | null;
}

export interface LoyaltyProgram {
  id: string;
  merchant_id: string;
  name: string;
  type: 'points' | 'stamps' | 'visit' | 'tiered' | 'hybrid';
  points_per_rupee: number;
  points_label: string;
  stamp_goal: number;
  stamp_reward: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Membership {
  id: string;
  merchant_id: string;
  name: string;
  tier: 'standard' | 'silver' | 'gold' | 'platinum' | 'vip';
  benefits: string[];
  fee: number;
  duration_months: number;
  is_active: boolean;
  created_at: string;
}

export interface CustomerMerchant {
  id: string;
  merchant_id: string;
  user_id: string;
  membership_id: string | null;
  tier: string;
  total_visits: number;
  total_spent: number;
  last_visit_at: string | null;
  joined_at: string;
}

export interface Wallet {
  id: string;
  customer_merchant_id: string;
  balance: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  updated_at: string;
}

export interface LedgerEntry {
  id: string;
  wallet_id: string;
  customer_merchant_id: string;
  merchant_id: string;
  entry_type: 'earn' | 'redeem' | 'expire' | 'adjust' | 'reverse' | 'bonus';
  points: number;
  balance_after: number;
  reason: string | null;
  transaction_id: string | null;
  staff_id: string | null;
  idempotency_key: string | null;
  created_at: string;
}

export interface StampCard {
  id: string;
  customer_merchant_id: string;
  merchant_id: string;
  program_id: string | null;
  stamps_earned: number;
  stamps_redeemed: number;
  goal: number;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Reward {
  id: string;
  merchant_id: string;
  name: string;
  description: string | null;
  points_cost: number;
  stamp_cost: number;
  type: 'discount' | 'free_item' | 'cashback' | 'voucher' | 'experience' | 'upgrade';
  value: string | null;
  min_tier: string;
  quantity: number | null;
  quantity_used: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface Redemption {
  id: string;
  reward_id: string | null;
  customer_merchant_id: string;
  merchant_id: string;
  points_spent: number;
  stamps_spent: number;
  code: string;
  status: 'pending' | 'verified' | 'used' | 'expired' | 'cancelled';
  verified_by: string | null;
  verified_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface Campaign {
  id: string;
  merchant_id: string;
  name: string;
  type: string;
  channel: 'whatsapp' | 'email' | 'push' | 'sms';
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
  message: string | null;
  audience_filter: Record<string, unknown>;
  scheduled_at: string | null;
  sent_count: number;
  delivered_count: number;
  opened_count: number;
  responded_count: number;
  created_at: string;
}

export interface Geofence {
  id: string;
  merchant_id: string;
  branch_id: string | null;
  name: string;
  latitude: number;
  longitude: number;
  radius_m: number;
  campaign_id: string | null;
  message: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  merchant_id: string;
  branch_id: string | null;
  customer_merchant_id: string | null;
  user_id: string | null;
  amount: number;
  type: 'purchase' | 'visit' | 'manual' | 'adjustment' | 'redemption';
  points_earned: number;
  stamps_earned: number;
  staff_id: string | null;
  idempotency_key: string | null;
  note: string | null;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  price_monthly: number;
  price_annual: number;
  max_branches: number;
  max_customers: number;
  max_campaigns: number;
  features: string[];
  is_active: boolean;
  sort_order: number;
}

export interface Subscription {
  id: string;
  merchant_id: string;
  plan_id: string;
  billing_cycle: 'monthly' | 'annual';
  status: 'trial' | 'active' | 'past_due' | 'cancelled' | 'suspended';
  started_at: string;
  current_period_end: string | null;
  cancelled_at: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  merchant_id: string;
  subscription_id: string | null;
  amount: number;
  gst: number;
  total: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  invoice_number: string;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface Partner {
  id: string;
  user_id: string;
  agency_name: string;
  referral_code: string;
  commission_rate: number;
  status: 'active' | 'suspended' | 'terminated';
  created_at: string;
}

export interface PartnerReferral {
  id: string;
  partner_id: string;
  merchant_id: string | null;
  business_name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: 'lead' | 'contacted' | 'demo' | 'onboarded' | 'rejected';
  notes: string | null;
  created_at: string;
}

export interface Commission {
  id: string;
  partner_id: string;
  merchant_id: string | null;
  referral_id: string | null;
  amount: number;
  type: 'signup' | 'recurring' | 'bonus';
  status: 'pending' | 'paid' | 'forfeited';
  period: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  merchant_id: string | null;
  title: string;
  body: string | null;
  type: 'info' | 'reward' | 'points' | 'campaign' | 'system' | 'geofence';
  is_read: boolean;
  data: Record<string, unknown>;
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  user_id: string;
  merchant_id: string | null;
  channel: 'whatsapp' | 'email' | 'push' | 'sms' | 'location';
  granted: boolean;
  revoked_at: string | null;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  merchant_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  details: Record<string, unknown>;
  ip: string | null;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  merchant_id: string | null;
  subject: string;
  description: string | null;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface Coupon {
  id: string;
  merchant_id: string;
  code: string;
  name: string;
  description: string | null;
  discount_type: 'percent' | 'fixed' | 'item';
  discount_value: number;
  min_spend: number;
  max_uses: number | null;
  uses: number;
  valid_from: string | null;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
}
