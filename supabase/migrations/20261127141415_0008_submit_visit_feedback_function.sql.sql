/*
# Submit visit feedback (SECURITY DEFINER) + thank-you stamp

1. Plain-English summary
   Customers rate their visit from their DUKAAN+ card. This server function is
   the single write path for feedback: it validates the rating, prevents a
   customer from rating the same business twice in one day (even with two
   devices at once), stores the feedback, and — if the business has enabled
   thank-you stamps — adds those stamps to the customer's stamp card and logs
   the reason. Customers can also delete their own feedback, which simply
   removes the row (no refund of stamps).

2. New Functions
   - `submit_visit_feedback(p_merchant_id uuid, p_rating int,
     p_comment text DEFAULT NULL, p_would_recommend boolean DEFAULT NULL,
     p_went_to_google boolean DEFAULT false) RETURNS jsonb`
     - Runs as SECURITY DEFINER with a fixed search_path.
     - Authorizes the caller from the session only (auth.uid()); never from a
       parameter.
     - Validates rating is between 1 and 5.
     - Looks up the merchant's `feedback_reward_stamps` setting (0 = disabled).
     - Claims the "once per day" slot atomically: INSERT ... ON CONFLICT
       DO NOTHING against the daily unique index, then reports 'already_rated'
       when no row was inserted.
     - On success inserts the feedback row (finding or creating the
       customer_merchants row), then adds the thank-you stamps to the open
       stamp card (creating one if needed) and records a ledger 'bonus' entry.
     - Returns { status, feedback_id, stamps_awarded }.
   - `delete_own_feedback(p_feedback_id uuid) RETURNS void`
     - Deletes a visit_feedback row only when it belongs to the caller.

3. Security
   - Both functions run as their owner (definer) so customers never need
     direct INSERT on visit_feedback, wallets, ledger or stamp_cards for this
     flow.
   - The caller is derived from auth.uid() — no caller-supplied identity.
   - EXECUTE is revoked from PUBLIC and anon, granted to authenticated only.
   - Existing RLS policies and grants are unchanged.

4. Important notes
   - Stamps are added directly (not via process_earn) so submitting feedback
     never inflates points, visit counts or spend totals.
   - The daily limit keys off the UTC date of the visit_feedback row, matching
     the unique index added in migration 0007.
   - Idempotent: safe to re-run (CREATE OR REPLACE + IF EXISTS guards).
*/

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

      v_stamps_awarded := v_reward_stamps;
    END IF;
  END IF;

  RETURN jsonb_build_object('status', 'ok', 'feedback_id', v_feedback_id, 'stamps_awarded', v_stamps_awarded);
END;
$$;

CREATE OR REPLACE FUNCTION delete_own_feedback(p_feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM visit_feedback
  WHERE id = p_feedback_id AND user_id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION submit_visit_feedback(uuid, int, text, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION submit_visit_feedback(uuid, int, text, boolean, boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION delete_own_feedback(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION delete_own_feedback(uuid) TO authenticated;
