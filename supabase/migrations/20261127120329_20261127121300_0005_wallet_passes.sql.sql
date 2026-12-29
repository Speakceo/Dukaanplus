/*
# Wallet passes + real demo wallet state

1. Purpose
- The QR demo previously showed hard-coded "120 points / Gold" visuals while the
  real database wallet for the demo customer was empty (0 points, no stamps).
  Real Apple/Google Wallet passes need truthful data, so this migration
  (a) tops up the demo wallet to the advertised 120 points / Gold tier,
  (b) creates a "wallet_passes" table recording every pass a customer saves,
  (c) ensures the demo join row exists.

2. New Table
- `wallet_passes`
  - `id` uuid primary key
  - `user_id` uuid not null (auth user who saved the pass)
  - `merchant_id` uuid not null (merchant the pass belongs to)
  - `platform` text not null, check ('apple','google','pwa')
  - `pass_type` text not null default 'loyalty' check ('loyalty','membership','coupon')
  - `serial` text not null unique — stable pass serial; Apple uses it for updates
  - `external_id` text — Google Wallet object id once saved
  - `created_at`, `updated_at`

3. Security
- RLS enabled on `wallet_passes`.
- SELECT/INSERT/DELETE for authenticated users on their own rows only.
- UPDATE not granted (passes are managed by the edge function via service role).
- service_role has full grants for the wallet-pass edge function.
- No anon grants.

4. Demo data
- Demo customer (demo@minto.app) joined Brew & Co Demo gets wallet balance 120,
  lifetime_earned 120, tier Gold, total_visits 3, and one active stamp card (4/5)
  so pass content matches the marketing demo exactly.

5. Notes
- Idempotent: safe to re-run. Looks up the demo customer by email and the
  merchant by slug 'brew-co-demo' rather than copying ids.
- No destructive operations; no transaction control statements.
*/

-- ========== 1. wallet_passes table ==========
CREATE TABLE IF NOT EXISTS wallet_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('apple','google','pwa')),
  pass_type text NOT NULL DEFAULT 'loyalty' CHECK (pass_type IN ('loyalty','membership','coupon')),
  serial text NOT NULL UNIQUE DEFAULT 'mp_' || replace(gen_random_uuid()::text, '-', ''),
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wallet_passes_user_idx ON wallet_passes (user_id);
CREATE INDEX IF NOT EXISTS wallet_passes_merchant_idx ON wallet_passes (merchant_id);
CREATE INDEX IF NOT EXISTS wallet_passes_serial_idx ON wallet_passes (serial);

ALTER TABLE wallet_passes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON wallet_passes TO authenticated;
GRANT ALL ON wallet_passes TO service_role;

DROP POLICY IF EXISTS "wp_select_own" ON wallet_passes;
CREATE POLICY "wp_select_own" ON wallet_passes FOR SELECT
TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "wp_insert_own" ON wallet_passes;
CREATE POLICY "wp_insert_own" ON wallet_passes FOR INSERT
TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "wp_delete_own" ON wallet_passes;
CREATE POLICY "wp_delete_own" ON wallet_passes FOR DELETE
TO authenticated USING (user_id = auth.uid());

-- ========== 2. Real demo wallet state (120 pts / Gold) ==========
DO $$
DECLARE
  v_user uuid;
  v_merchant uuid;
  v_cm uuid;
  v_wallet_id uuid;
  v_program uuid;
BEGIN
  SELECT id INTO v_user FROM auth.users WHERE email = 'demo@minto.app';
  SELECT id INTO v_merchant FROM public.merchants WHERE slug = 'brew-co-demo';

  IF v_user IS NULL OR v_merchant IS NULL THEN
    RETURN; -- demo accounts not present in a rebuilt database; nothing to seed
  END IF;

  -- Ensure the join row exists
  SELECT id INTO v_cm FROM public.customer_merchants
    WHERE merchant_id = v_merchant AND user_id = v_user;
  IF v_cm IS NULL THEN
    INSERT INTO public.customer_merchants (merchant_id, user_id, tier, total_visits, total_spent, joined_at)
    VALUES (v_merchant, v_user, 'gold', 3, 2450, now())
    RETURNING id INTO v_cm;
  ELSE
    UPDATE public.customer_merchants SET tier = 'gold', total_visits = 3, total_spent = 2450
      WHERE id = v_cm;
  END IF;

  -- Ensure the wallet exists and holds the advertised 120 points
  SELECT id INTO v_wallet_id FROM public.wallets WHERE customer_merchant_id = v_cm;
  IF v_wallet_id IS NULL THEN
    INSERT INTO public.wallets (customer_merchant_id, balance, lifetime_earned, lifetime_redeemed)
    VALUES (v_cm, 120, 120, 0);
  ELSE
    UPDATE public.wallets SET balance = 120, lifetime_earned = GREATEST(lifetime_earned, 120)
      WHERE id = v_wallet_id;
  END IF;

  -- Stamp card 4/5 to match the demo card screen
  SELECT id INTO v_program FROM public.loyalty_programs WHERE merchant_id = v_merchant AND is_active = true LIMIT 1;
  IF v_program IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.stamp_cards WHERE customer_merchant_id = v_cm AND merchant_id = v_merchant
  ) THEN
    INSERT INTO public.stamp_cards (customer_merchant_id, merchant_id, program_id, stamps_earned, stamps_redeemed, goal, completed)
    VALUES (v_cm, v_merchant, v_program, 4, 0, 5, false);
  END IF;
END;
$$;
