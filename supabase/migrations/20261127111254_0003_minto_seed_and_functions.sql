/*
# MINTO Seed Data & Loyalty Engine Functions

## Seeds
- 5 SaaS plans: starter, growth, pro, business, enterprise

## Functions
- process_earn(): SECURITY DEFINER — atomically awards points for a transaction with idempotency.
  Creates/updates wallet, ledger entry, stamp card, customer_merchant stats. Prevents double-spending
  via idempotency_key on ledger. Only callable by authenticated users.
- process_redeem(): SECURITY DEFINER — atomically deducts points and creates a redemption code.
  Prevents overdraft and double redemption. Returns the redemption code.
- verify_redemption(): SECURITY DEFINER — merchant staff verifies a redemption code.
  Marks as used, prevents reuse.
*/

-- ========== seed plans ==========
INSERT INTO plans (id, name, price_monthly, price_annual, max_branches, max_customers, max_campaigns, features, sort_order) VALUES
  ('starter', 'Starter', 799, 7990, 1, 500, 5, '["QR codes","Stamp cards","Points loyalty","Basic analytics","1 branch"]'::jsonb, 1),
  ('growth', 'Growth', 1999, 19990, 3, 2000, 20, '["Everything in Starter","3 branches","Campaigns","Geofencing","CRM segments","WhatsApp campaigns"]'::jsonb, 2),
  ('pro', 'Pro', 3999, 39990, 10, 10000, 100, '["Everything in Growth","10 branches","AI assistant","Apple Wallet","Google Wallet","Memberships","Bookings"]'::jsonb, 3),
  ('business', 'Business', 7999, 79990, 50, 50000, 500, '["Everything in Pro","50 branches","Priority support","Custom branding","API access","Webhooks"]'::jsonb, 4),
  ('enterprise', 'Enterprise', 0, 0, 999, 999999, 9999, '["Everything in Business","Unlimited branches","Dedicated manager","SLA","Custom integrations","On-premise option"]'::jsonb, 5)
ON CONFLICT (id) DO NOTHING;

-- ========== process_earn function ==========
-- Awards points for a transaction atomically with idempotency
CREATE OR REPLACE FUNCTION process_earn(
  p_merchant_id uuid,
  p_user_id uuid,
  p_amount numeric,
  p_points int,
  p_stamps int DEFAULT 0,
  p_transaction_type text DEFAULT 'purchase',
  p_branch_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
  p_staff_id uuid DEFAULT NULL,
  p_note text DEFAULT NULL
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
BEGIN
  -- Check idempotency: if this key already processed, return existing result
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_ledger_id FROM ledger WHERE idempotency_key = p_idempotency_key LIMIT 1;
    IF v_ledger_id IS NOT NULL THEN
      RETURN jsonb_build_object('status', 'duplicate', 'ledger_id', v_ledger_id);
    END IF;
  END IF;

  -- Find or create customer_merchant
  SELECT * INTO v_cm FROM customer_merchants WHERE merchant_id = p_merchant_id AND user_id = p_user_id;
  IF NOT FOUND THEN
    INSERT INTO customer_merchants (merchant_id, user_id)
    VALUES (p_merchant_id, p_user_id)
    RETURNING * INTO v_cm;
  END IF;

  -- Find or create wallet
  SELECT * INTO v_wallet FROM wallets WHERE customer_merchant_id = v_cm.id;
  IF NOT FOUND THEN
    INSERT INTO wallets (customer_merchant_id, balance, lifetime_earned, lifetime_redeemed)
    VALUES (v_cm.id, 0, 0, 0)
    RETURNING * INTO v_wallet;
  END IF;

  -- Create transaction record
  INSERT INTO transactions (merchant_id, branch_id, customer_merchant_id, user_id, amount, type, points_earned, stamps_earned, staff_id, idempotency_key, note)
  VALUES (p_merchant_id, p_branch_id, v_cm.id, p_user_id, p_amount, p_transaction_type, p_points, p_stamps, p_staff_id, p_idempotency_key, p_note)
  RETURNING id INTO v_txn_id;

  -- Update wallet balance
  v_new_balance := v_wallet.balance + p_points;
  UPDATE wallets SET balance = v_new_balance, lifetime_earned = lifetime_earned + p_points, updated_at = now()
    WHERE id = v_wallet.id;

  -- Insert ledger entry
  INSERT INTO ledger (wallet_id, customer_merchant_id, merchant_id, entry_type, points, balance_after, reason, transaction_id, staff_id, idempotency_key)
  VALUES (v_wallet.id, v_cm.id, p_merchant_id, 'earn', p_points, v_new_balance, p_note, v_txn_id, p_staff_id, p_idempotency_key);

  -- Update customer_merchant stats
  UPDATE customer_merchants
    SET total_visits = total_visits + 1,
        total_spent = total_spent + p_amount,
        last_visit_at = now()
    WHERE id = v_cm.id;

  -- Handle stamps if applicable
  IF p_stamps > 0 THEN
    SELECT * INTO v_program FROM loyalty_programs WHERE merchant_id = p_merchant_id AND type IN ('stamps','hybrid') AND is_active = true LIMIT 1;
    IF FOUND THEN
      SELECT * INTO v_stamp_card FROM stamp_cards WHERE customer_merchant_id = v_cm.id AND merchant_id = p_merchant_id AND completed = false LIMIT 1;
      IF NOT FOUND THEN
        INSERT INTO stamp_cards (customer_merchant_id, merchant_id, program_id, stamps_earned, stamps_redeemed, goal, completed)
        VALUES (v_cm.id, p_merchant_id, v_program.id, 0, 0, v_program.stamp_goal, false)
        RETURNING * INTO v_stamp_card;
      END IF;
      UPDATE stamp_cards SET stamps_earned = stamps_earned + p_stamps, updated_at = now(),
        completed = (stamps_earned + p_stamps >= goal)
        WHERE id = v_stamp_card.id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'points_earned', p_points,
    'new_balance', v_new_balance,
    'transaction_id', v_txn_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION process_earn(uuid, uuid, numeric, int, int, text, uuid, text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION process_earn(uuid, uuid, numeric, int, int, text, uuid, text, uuid, text) TO authenticated;

-- ========== process_redeem function ==========
-- Atomically deducts points and creates a redemption code
CREATE OR REPLACE FUNCTION process_redeem(
  p_merchant_id uuid,
  p_user_id uuid,
  p_reward_id uuid DEFAULT NULL,
  p_points_cost int DEFAULT 0,
  p_stamps_cost int DEFAULT 0,
  p_note text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cm customer_merchants%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_new_balance int;
  v_code text;
  v_redemption_id uuid;
  v_reward rewards%ROWTYPE;
BEGIN
  -- Get customer_merchant
  SELECT * INTO v_cm FROM customer_merchants WHERE merchant_id = p_merchant_id AND user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer has not joined this merchant';
  END IF;

  -- Get wallet
  SELECT * INTO v_wallet FROM wallets WHERE customer_merchant_id = v_cm.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No wallet found';
  END IF;

  -- Validate reward if provided
  IF p_reward_id IS NOT NULL THEN
    SELECT * INTO v_reward FROM rewards WHERE id = p_reward_id AND merchant_id = p_merchant_id AND is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Reward not found or inactive';
    END IF;
    p_points_cost := v_reward.points_cost;
    p_stamps_cost := v_reward.stamp_cost;
  END IF;

  -- Check sufficient balance
  IF v_wallet.balance < p_points_cost THEN
    RAISE EXCEPTION 'Insufficient points balance';
  END IF;

  -- Deduct points
  v_new_balance := v_wallet.balance - p_points_cost;
  UPDATE wallets SET balance = v_new_balance, lifetime_redeemed = lifetime_redeemed + p_points_cost, updated_at = now()
    WHERE id = v_wallet.id;

  -- Generate unique code
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  -- Create redemption
  INSERT INTO redemptions (reward_id, customer_merchant_id, merchant_id, points_spent, stamps_spent, code, status, expires_at)
  VALUES (p_reward_id, v_cm.id, p_merchant_id, p_points_cost, p_stamps_cost, v_code, 'pending', now() + interval '24 hours')
  RETURNING id INTO v_redemption_id;

  -- Ledger entry
  INSERT INTO ledger (wallet_id, customer_merchant_id, merchant_id, entry_type, points, balance_after, reason)
  VALUES (v_wallet.id, v_cm.id, p_merchant_id, 'redeem', -p_points_cost, v_new_balance, COALESCE(p_note, 'Redemption: ' || v_code));

  -- Update reward usage count
  IF p_reward_id IS NOT NULL THEN
    UPDATE rewards SET quantity_used = quantity_used + 1 WHERE id = p_reward_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'code', v_code,
    'redemption_id', v_redemption_id,
    'points_spent', p_points_cost,
    'new_balance', v_new_balance
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION process_redeem(uuid, uuid, uuid, int, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION process_redeem(uuid, uuid, uuid, int, int, text) TO authenticated;

-- ========== verify_redemption function ==========
-- Merchant staff verifies a redemption code
CREATE OR REPLACE FUNCTION verify_redemption(
  p_code text,
  p_merchant_id uuid,
  p_staff_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_redemption redemptions%ROWTYPE;
BEGIN
  SELECT * INTO v_redemption FROM redemptions WHERE code = p_code AND merchant_id = p_merchant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid redemption code';
  END IF;

  IF v_redemption.status = 'used' THEN
    RAISE EXCEPTION 'Redemption code already used';
  END IF;

  IF v_redemption.status = 'expired' OR (v_redemption.expires_at IS NOT NULL AND v_redemption.expires_at < now()) THEN
    UPDATE redemptions SET status = 'expired' WHERE id = v_redemption.id;
    RAISE EXCEPTION 'Redemption code has expired';
  END IF;

  UPDATE redemptions
    SET status = 'used', verified_by = p_staff_id, verified_at = now()
    WHERE id = v_redemption.id;

  RETURN jsonb_build_object('status', 'ok', 'code', p_code, 'reward_id', v_redemption.reward_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION verify_redemption(text, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION verify_redemption(text, uuid, uuid) TO authenticated;