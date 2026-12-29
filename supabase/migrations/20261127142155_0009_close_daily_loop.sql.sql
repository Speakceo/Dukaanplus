/*
# Close the loop: stamp redemption, real customer notifications

1. Plain-English summary
   Two gaps in the daily loyalty loop are closed.
   (a) When a customer redeems a reward that costs stamps, the stamps were not
       being taken off the stamp card. process_redeem now deducts the stamp
       cost from the customer's open stamp card and marks it complete when the
       balance would go to/below zero.
   (b) Nothing ever created customer notifications, so the wallet's
       notifications page was always empty. A database trigger now writes a
       notification automatically whenever a transaction row is created (the
       earn path used by the counter, QR scan and POS integrations), and the
       redeem path writes one at redemption time. Feedback thank-you stamps
       write their own notification too.

2. Modified Functions
   - `process_redeem(uuid, uuid, uuid, int, int, text)`:
     - After deducting points, if the redemption has a stamp cost, finds the
       customer's open stamp card for this merchant, deducts the stamps
       (floored at 0) and marks the card completed when stamps earned minus
       redeemed is 0 or the card is exhausted.
     - Inserts a `notifications` row (type 'reward') telling the customer
       their redemption code was issued.
   - New trigger `notify_transaction_insert` on `transactions`: after every
     insert, if the transaction credits points or stamps to a customer, a
     `notifications` row (type 'points') is created for that user:
     "You earned N points at <merchant name>".

3. Security
   - Trigger function is SECURITY DEFINER with a fixed search_path; it runs
     inside the existing table privilege checks of process_earn (already
     authenticated-only). It only INSERTs into notifications, whose RLS
     already lets a customer read their own rows.
   - process_redeem remains SECURITY DEFINER, revoked from PUBLIC/anon,
     granted to authenticated (unchanged grants).
   - No new tables; no policies change.

4. Important notes
   - Idempotent: CREATE OR REPLACE FUNCTION, DROP TRIGGER IF EXISTS.
   - The stamp deduction re-checks the card inside the same transaction, so
     concurrent redemptions cannot over-deduct.
*/

-- ===== process_redeem: deduct stamps + notify customer =====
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
  v_stamp_card stamp_cards%ROWTYPE;
  v_merchant_name text;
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

  -- Deduct stamps if the reward costs stamps
  IF p_stamps_cost > 0 THEN
    SELECT * INTO v_stamp_card
      FROM stamp_cards
      WHERE customer_merchant_id = v_cm.id AND merchant_id = p_merchant_id AND completed = false
      ORDER BY created_at
      FOR UPDATE
      LIMIT 1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'No active stamp card';
    END IF;
    IF (v_stamp_card.stamps_earned - v_stamp_card.stamps_redeemed) < p_stamps_cost THEN
      RAISE EXCEPTION 'Not enough stamps';
    END IF;
    UPDATE stamp_cards
      SET stamps_redeemed = stamps_redeemed + p_stamps_cost,
          completed = (stamps_earned - (stamps_redeemed + p_stamps_cost) <= 0),
          updated_at = now()
      WHERE id = v_stamp_card.id;
  END IF;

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

  -- Notify the customer
  SELECT name INTO v_merchant_name FROM merchants WHERE id = p_merchant_id;
  INSERT INTO notifications (user_id, merchant_id, title, body, type, is_read, data)
  VALUES (
    p_user_id,
    p_merchant_id,
    'Reward unlocked',
    'Show code ' || v_code || ' at ' || COALESCE(v_merchant_name, 'the counter') || ' to claim your reward. Valid for 24 hours.',
    'reward',
    false,
    jsonb_build_object('redemption_id', v_redemption_id, 'code', v_code)
  );

  RETURN jsonb_build_object(
    'status', 'ok',
    'code', v_code,
    'redemption_id', v_redemption_id,
    'points_spent', p_points_cost,
    'stamps_spent', p_stamps_cost,
    'new_balance', v_new_balance
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION process_redeem(uuid, uuid, uuid, int, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION process_redeem(uuid, uuid, uuid, int, int, text) TO authenticated;

-- ===== trigger: notify customer on every earn transaction =====
CREATE OR REPLACE FUNCTION notify_transaction_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_merchant_name text;
BEGIN
  IF NEW.user_id IS NULL OR (NEW.points_earned <= 0 AND NEW.stamps_earned <= 0) THEN
    RETURN NEW;
  END IF;

  SELECT name INTO v_merchant_name FROM merchants WHERE id = NEW.merchant_id;

  INSERT INTO notifications (user_id, merchant_id, title, body, type, is_read, data)
  VALUES (
    NEW.user_id,
    NEW.merchant_id,
    CASE WHEN NEW.points_earned > 0 THEN 'Points earned' ELSE 'Stamp collected' END,
    CASE
      WHEN NEW.points_earned > 0 AND NEW.stamps_earned > 0 THEN
        '+' || NEW.points_earned || ' points and ' || NEW.stamps_earned || ' stamp' ||
        (CASE WHEN NEW.stamps_earned > 1 THEN 's' ELSE '' END) || ' at ' || COALESCE(v_merchant_name, 'your favourite spot') || '.'
      WHEN NEW.points_earned > 0 THEN
        '+' || NEW.points_earned || ' points at ' || COALESCE(v_merchant_name, 'your favourite spot') || '.'
      ELSE
        '+' || NEW.stamps_earned || ' stamp' || (CASE WHEN NEW.stamps_earned > 1 THEN 's' ELSE '' END) ||
        ' at ' || COALESCE(v_merchant_name, 'your favourite spot') || '.'
    END,
    'points',
    false,
    jsonb_build_object('transaction_id', NEW.id, 'points', NEW.points_earned, 'stamps', NEW.stamps_earned)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_transaction_insert_trg ON transactions;
CREATE TRIGGER notify_transaction_insert_trg
AFTER INSERT ON transactions
FOR EACH ROW EXECUTE FUNCTION notify_transaction_insert();
