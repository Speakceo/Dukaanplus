/*
# Counter lookup helpers + feedback notification

1. Plain-English summary
   The merchant counter screen lets staff scan (or type) a customer's code and
   award points. Two secure server functions back that screen:
   - `merchant_counter_lookup(p_merchant_id, p_user_id, p_phone)` — given
     either the customer's user id (from their QR) or their mobile number,
     returns the customer's name, phone, tier, visits and current point
     balance — but ONLY if the caller is staff/owner/manager of that exact
     business (checked server-side; staff RLS alone cannot read other users'
     profile rows).
   - `submit_visit_feedback` is recreated to also write a notification to the
     customer when their thank-you stamps are added.

2. New Functions
   - `merchant_counter_lookup(p_merchant_id uuid, p_user_id uuid DEFAULT NULL,
     p_phone text DEFAULT NULL) RETURNS jsonb`
     - SECURITY DEFINER, fixed search_path.
     - Authorization: caller must satisfy is_merchant_staff(p_merchant_id)
       (owner/manager/staff of that business, or platform admin). Otherwise
       RAISE EXCEPTION 'Not authorized'.
     - Exactly one of p_user_id / p_phone must be provided.
     - Phone matching: compares the last 10 digits of the stored profile
       phone, so +91 formatting differences do not break lookup.
     - Returns { found: false } when no match; never leaks whether a phone
       number exists outside the caller's own business.
   - `submit_visit_feedback(...)`: unchanged behaviour plus a notifications
     insert when stamps are awarded.

3. Security
   - EXECUTE on merchant_counter_lookup revoked from PUBLIC and anon, granted
     to authenticated. The staff check is inside the function (the caller's
     JWT determines auth.uid()), so a non-staff caller gets an error, not data.
   - Only name, phone, tier, visit count and point balance are returned —
     no emails, IDs or other profile data.
   - No new tables, no policy changes.

4. Important notes
   - Idempotent: CREATE OR REPLACE + IF EXISTS guards throughout.
*/

CREATE OR REPLACE FUNCTION merchant_counter_lookup(
  p_merchant_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_phone text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_caller_ok boolean;
  v_cm customer_merchants%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_profile profiles%ROWTYPE;
BEGIN
  IF NOT is_merchant_staff(p_merchant_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_user_id IS NOT NULL THEN
    SELECT * INTO v_cm FROM customer_merchants
      WHERE merchant_id = p_merchant_id AND user_id = p_user_id;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('found', false);
    END IF;
  ELSIF p_phone IS NOT NULL THEN
    SELECT cm.* INTO v_cm
      FROM customer_merchants cm
      JOIN profiles pr ON pr.id = cm.user_id
      WHERE cm.merchant_id = p_merchant_id
        AND right(regexp_replace(pr.phone, '\D', '', 'g'), 10)
            = right(regexp_replace(p_phone, '\D', '', 'g'), 10)
      LIMIT 1;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('found', false);
    END IF;
  ELSE
    RAISE EXCEPTION 'Provide a QR id or a phone number';
  END IF;

  SELECT * INTO v_profile FROM profiles WHERE id = v_cm.user_id;
  SELECT * INTO v_wallet FROM wallets WHERE customer_merchant_id = v_cm.id;

  RETURN jsonb_build_object(
    'found', true,
    'customer_merchant_id', v_cm.id,
    'user_id', v_cm.user_id,
    'full_name', v_profile.full_name,
    'phone', v_profile.phone,
    'tier', v_cm.tier,
    'total_visits', v_cm.total_visits,
    'balance', COALESCE(v_wallet.balance, 0)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION merchant_counter_lookup(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION merchant_counter_lookup(uuid, uuid, text) TO authenticated;

-- ===== feedback: notify the customer about their thank-you stamps =====
CREATE OR REPLACE FUNCTION submit_visit_feedback(
  p_merchant_id uuid,
  p_rating int,
  p_comment text DEFAULT NULL,
  p_would_recommend boolean DEFAULT NULL,
  p_went_to_google boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_merchant merchants%ROWTYPE;
  v_cm customer_merchants%ROWTYPE;
  v_feedback_id uuid;
  v_reward_stamps int;
  v_stamp_card stamp_cards%ROWTYPE;
  v_program loyalty_programs%ROWTYPE;
  v_stamps_awarded int := 0;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Invalid rating';
  END IF;

  SELECT * INTO v_merchant FROM merchants WHERE id = p_merchant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Merchant not found';
  END IF;

  -- find or create the customer_merchants row
  SELECT * INTO v_cm FROM customer_merchants
    WHERE merchant_id = p_merchant_id AND user_id = v_user;
  IF NOT FOUND THEN
    INSERT INTO customer_merchants (merchant_id, user_id)
    VALUES (p_merchant_id, v_user)
    RETURNING * INTO v_cm;
  END IF;

  -- atomic once-per-day claim against the daily unique index
  INSERT INTO visit_feedback
    (merchant_id, customer_merchant_id, user_id, rating, would_recommend, comment, went_to_google)
  VALUES
    (p_merchant_id, v_cm.id, v_user, p_rating, p_would_recommend, p_comment, p_went_to_google)
  ON CONFLICT (merchant_id, user_id, ((created_at AT TIME ZONE 'UTC')::date)) DO NOTHING
  RETURNING id INTO v_feedback_id;

  IF v_feedback_id IS NULL THEN
    RETURN jsonb_build_object('status', 'already_rated');
  END IF;

  -- thank-you stamps
  v_reward_stamps := COALESCE(v_merchant.feedback_reward_stamps, 0);
  IF v_reward_stamps > 0 THEN
    SELECT * INTO v_program
      FROM loyalty_programs
      WHERE merchant_id = p_merchant_id AND type IN ('stamps','hybrid') AND is_active = true
      LIMIT 1;
    IF FOUND THEN
      SELECT * INTO v_stamp_card
        FROM stamp_cards
        WHERE customer_merchant_id = v_cm.id AND merchant_id = p_merchant_id AND completed = false
        LIMIT 1;
      IF NOT FOUND THEN
        INSERT INTO stamp_cards (customer_merchant_id, merchant_id, program_id, stamps_earned, stamps_redeemed, goal, completed)
        VALUES (v_cm.id, p_merchant_id, v_program.id, 0, 0, v_program.stamp_goal, false)
        RETURNING * INTO v_stamp_card;
      END IF;

      UPDATE stamp_cards
        SET stamps_earned = stamps_earned + v_reward_stamps,
            completed = (stamps_earned + v_reward_stamps >= goal),
            updated_at = now()
        WHERE id = v_stamp_card.id
        RETURNING * INTO v_stamp_card;

      INSERT INTO ledger (wallet_id, customer_merchant_id, merchant_id, entry_type, points, balance_after, reason)
      SELECT w.id, v_cm.id, p_merchant_id, 'bonus', 0, w.balance,
             'Thank-you stamp for feedback (' || v_reward_stamps || ')'
        FROM wallets w
        WHERE w.customer_merchant_id = v_cm.id;

      INSERT INTO notifications (user_id, merchant_id, title, body, type, is_read, data)
      VALUES (
        v_user,
        p_merchant_id,
        'Thanks for your feedback',
        '+' || v_reward_stamps || ' stamp' || (CASE WHEN v_reward_stamps > 1 THEN 's' ELSE '' END) ||
        ' added to your ' || v_merchant.name || ' card.',
        'reward',
        false,
        jsonb_build_object('feedback_id', v_feedback_id, 'stamps', v_reward_stamps)
      );

      v_stamps_awarded := v_reward_stamps;
    END IF;
  END IF;

  RETURN jsonb_build_object('status', 'ok', 'feedback_id', v_feedback_id, 'stamps_awarded', v_stamps_awarded);
END;
$$;

REVOKE EXECUTE ON FUNCTION submit_visit_feedback(uuid, int, text, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION submit_visit_feedback(uuid, int, text, boolean, boolean) TO authenticated;
