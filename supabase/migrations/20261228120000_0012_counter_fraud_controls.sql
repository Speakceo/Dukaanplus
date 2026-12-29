/*
  Counter fraud controls

  - Live scan challenges: QR is a 90s one-time nonce. A photo of yesterday's
    code cannot award points.
  - process_earn is staff-only. Customers cannot credit themselves.
  - Points and stamps are computed from the bill amount × programme rates.
    Client-supplied p_points / p_stamps are ignored.
  - Velocity: one earn per member per shop every 45 seconds.
*/

CREATE TABLE IF NOT EXISTS scan_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  nonce text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE scan_challenges ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_scan_challenges_nonce ON scan_challenges(nonce);
CREATE INDEX IF NOT EXISTS idx_scan_challenges_user ON scan_challenges(user_id, merchant_id);

DROP POLICY IF EXISTS "scan_challenges_own_read" ON scan_challenges;
CREATE POLICY "scan_challenges_own_read" ON scan_challenges
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE ON scan_challenges TO authenticated;

-- Customer mints a live QR for a shop they already joined
CREATE OR REPLACE FUNCTION issue_scan_challenge(p_merchant_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nonce text;
  v_expires timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to show your card';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM customer_merchants
    WHERE merchant_id = p_merchant_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Join this shop before showing a card QR';
  END IF;

  DELETE FROM scan_challenges
    WHERE user_id = auth.uid()
      AND merchant_id = p_merchant_id
      AND consumed_at IS NULL;

  v_nonce := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_expires := now() + interval '90 seconds';

  INSERT INTO scan_challenges (user_id, merchant_id, nonce, expires_at)
  VALUES (auth.uid(), p_merchant_id, v_nonce, v_expires);

  RETURN jsonb_build_object(
    'nonce', v_nonce,
    'expires_at', v_expires,
    'payload', 'DUKAAN+LIVE:' || v_nonce
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION issue_scan_challenge(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION issue_scan_challenge(uuid) TO authenticated;

-- Staff peeks a live QR without consuming it (so a cancelled award can retry)
CREATE OR REPLACE FUNCTION lookup_scan_challenge(p_nonce text, p_merchant_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ch scan_challenges%ROWTYPE;
  v_cm customer_merchants%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_profile profiles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM staff WHERE user_id = auth.uid() AND merchant_id = p_merchant_id
  ) THEN
    RAISE EXCEPTION 'Only shop staff can scan customer cards';
  END IF;

  SELECT * INTO v_ch FROM scan_challenges WHERE nonce = upper(trim(p_nonce));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false, 'reason', 'unknown');
  END IF;
  IF v_ch.merchant_id <> p_merchant_id THEN
    RETURN jsonb_build_object('found', false, 'reason', 'wrong_shop');
  END IF;
  IF v_ch.consumed_at IS NOT NULL THEN
    RETURN jsonb_build_object('found', false, 'reason', 'used');
  END IF;
  IF v_ch.expires_at < now() THEN
    RETURN jsonb_build_object('found', false, 'reason', 'expired');
  END IF;

  SELECT * INTO v_cm FROM customer_merchants
    WHERE merchant_id = p_merchant_id AND user_id = v_ch.user_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false, 'reason', 'not_member');
  END IF;

  SELECT * INTO v_wallet FROM wallets WHERE customer_merchant_id = v_cm.id;
  SELECT * INTO v_profile FROM profiles WHERE id = v_ch.user_id;

  RETURN jsonb_build_object(
    'found', true,
    'nonce', v_ch.nonce,
    'customer_merchant_id', v_cm.id,
    'user_id', v_ch.user_id,
    'full_name', v_profile.full_name,
    'phone', v_profile.phone,
    'tier', v_cm.tier,
    'total_visits', v_cm.total_visits,
    'balance', COALESCE(v_wallet.balance, 0)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION lookup_scan_challenge(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION lookup_scan_challenge(text, uuid) TO authenticated;

DROP FUNCTION IF EXISTS process_earn(uuid, uuid, numeric, int, int, text, uuid, text, uuid, text);

CREATE OR REPLACE FUNCTION process_earn(
  p_merchant_id uuid,
  p_user_id uuid,
  p_amount numeric,
  p_points int DEFAULT 0,
  p_stamps int DEFAULT 0,
  p_transaction_type text DEFAULT 'purchase',
  p_branch_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
  p_staff_id uuid DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_scan_nonce text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cm customer_merchants%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_ledger_id uuid;
  v_txn_id uuid;
  v_new_balance int;
  v_stamp_card stamp_cards%ROWTYPE;
  v_program loyalty_programs%ROWTYPE;
  v_ch scan_challenges%ROWTYPE;
  v_points int;
  v_stamps int;
  v_rate numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM staff WHERE user_id = auth.uid() AND merchant_id = p_merchant_id
  ) THEN
    RAISE EXCEPTION 'Only shop staff can award points for a purchase';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 100000 THEN
    RAISE EXCEPTION 'Enter the actual bill amount (₹1–₹1,00,000)';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_ledger_id FROM ledger WHERE idempotency_key = p_idempotency_key LIMIT 1;
    IF v_ledger_id IS NOT NULL THEN
      RETURN jsonb_build_object('status', 'duplicate', 'ledger_id', v_ledger_id);
    END IF;
  END IF;

  -- Live QR path: photo of an old code fails here
  IF p_scan_nonce IS NOT NULL AND length(trim(p_scan_nonce)) > 0 THEN
    SELECT * INTO v_ch FROM scan_challenges WHERE nonce = upper(trim(p_scan_nonce)) FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'This QR is not a live card. Ask the customer to open DUKAAN+ and show a fresh code.';
    END IF;
    IF v_ch.merchant_id <> p_merchant_id OR v_ch.user_id <> p_user_id THEN
      RAISE EXCEPTION 'This QR belongs to a different shop or person';
    END IF;
    IF v_ch.consumed_at IS NOT NULL THEN
      RAISE EXCEPTION 'This code was already used. A photo of it will not work — ask for a fresh QR.';
    END IF;
    IF v_ch.expires_at < now() THEN
      RAISE EXCEPTION 'This QR expired. Ask the customer to open their card again.';
    END IF;
  END IF;

  SELECT * INTO v_cm FROM customer_merchants WHERE merchant_id = p_merchant_id AND user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer has not joined this shop';
  END IF;

  IF EXISTS (
    SELECT 1 FROM transactions
    WHERE customer_merchant_id = v_cm.id
      AND merchant_id = p_merchant_id
      AND created_at > now() - interval '45 seconds'
  ) THEN
    RAISE EXCEPTION 'This member was stamped less than a minute ago. Wait, then enter the next bill.';
  END IF;

  SELECT * INTO v_program FROM loyalty_programs WHERE merchant_id = p_merchant_id AND is_active = true LIMIT 1;
  v_rate := COALESCE(v_program.points_per_rupee, 1);
  -- Server computes points from the bill. Ignore client p_points.
  v_points := floor(p_amount * v_rate)::int;
  IF v_program.type IN ('stamps', 'hybrid') THEN
    v_stamps := 1;
  ELSE
    v_stamps := 0;
  END IF;
  -- p_points / p_stamps arguments are ignored on purpose

  SELECT * INTO v_wallet FROM wallets WHERE customer_merchant_id = v_cm.id;
  IF NOT FOUND THEN
    INSERT INTO wallets (customer_merchant_id, balance, lifetime_earned, lifetime_redeemed)
    VALUES (v_cm.id, 0, 0, 0)
    RETURNING * INTO v_wallet;
  END IF;

  INSERT INTO transactions (merchant_id, branch_id, customer_merchant_id, user_id, amount, type, points_earned, stamps_earned, staff_id, idempotency_key, note)
  VALUES (p_merchant_id, p_branch_id, v_cm.id, p_user_id, p_amount, p_transaction_type, v_points, v_stamps, COALESCE(p_staff_id, auth.uid()), p_idempotency_key, p_note)
  RETURNING id INTO v_txn_id;

  v_new_balance := v_wallet.balance + v_points;
  UPDATE wallets SET balance = v_new_balance, lifetime_earned = lifetime_earned + v_points, updated_at = now()
    WHERE id = v_wallet.id;

  INSERT INTO ledger (wallet_id, customer_merchant_id, merchant_id, entry_type, points, balance_after, reason, transaction_id, staff_id, idempotency_key)
  VALUES (v_wallet.id, v_cm.id, p_merchant_id, 'earn', v_points, v_new_balance, p_note, v_txn_id, COALESCE(p_staff_id, auth.uid()), p_idempotency_key);

  UPDATE customer_merchants
    SET total_visits = total_visits + 1,
        total_spent = total_spent + p_amount,
        last_visit_at = now()
    WHERE id = v_cm.id;

  IF v_stamps > 0 AND v_program.id IS NOT NULL THEN
    SELECT * INTO v_stamp_card FROM stamp_cards WHERE customer_merchant_id = v_cm.id AND merchant_id = p_merchant_id AND completed = false LIMIT 1;
    IF NOT FOUND THEN
      INSERT INTO stamp_cards (customer_merchant_id, merchant_id, program_id, stamps_earned, stamps_redeemed, goal, completed)
      VALUES (v_cm.id, p_merchant_id, v_program.id, 0, 0, v_program.stamp_goal, false)
      RETURNING * INTO v_stamp_card;
    END IF;
    UPDATE stamp_cards SET stamps_earned = stamps_earned + v_stamps, updated_at = now(),
      completed = (stamps_earned + v_stamps >= goal)
      WHERE id = v_stamp_card.id;
  END IF;

  IF v_ch.id IS NOT NULL THEN
    UPDATE scan_challenges SET consumed_at = now() WHERE id = v_ch.id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'points_earned', v_points,
    'stamps_earned', v_stamps,
    'new_balance', v_new_balance,
    'transaction_id', v_txn_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION process_earn(uuid, uuid, numeric, int, int, text, uuid, text, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION process_earn(uuid, uuid, numeric, int, int, text, uuid, text, uuid, text, text) TO authenticated;
