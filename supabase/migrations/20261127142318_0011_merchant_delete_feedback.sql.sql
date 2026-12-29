/*
# Merchant delete feedback (owner/staff privilege function)

1. Plain-English summary
   The merchant feedback inbox shows ratings and private notes for the
   business. Owners and managers can remove a wrong or resolved feedback
   entry. Customers can already delete their own feedback
   (delete_own_feedback). This function lets merchant staff delete a
   feedback row for THEIR business only, checked server-side.

2. New Functions
   - `merchant_delete_feedback(p_feedback_id uuid) RETURNS void`
     - SECURITY DEFINER, fixed search_path.
     - Authorizes the caller with is_merchant_staff() restricted to
       owner/manager roles for the business that owns the feedback row.
     - Deletes the single visit_feedback row matching the id.

3. Security
   - EXECUTE revoked from PUBLIC and anon, granted to authenticated.
   - The merchant_id is looked up from the row itself, never trusted from
     the caller.

4. Important notes
   - Idempotent (CREATE OR REPLACE, IF EXISTS guards).
*/

CREATE OR REPLACE FUNCTION merchant_delete_feedback(p_feedback_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_merchant_id uuid;
BEGIN
  SELECT merchant_id INTO v_merchant_id
    FROM visit_feedback
    WHERE id = p_feedback_id;

  IF v_merchant_id IS NULL THEN
    RETURN;
  END IF;

  IF NOT is_merchant_staff(v_merchant_id, ARRAY['owner','manager']) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  DELETE FROM visit_feedback WHERE id = p_feedback_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION merchant_delete_feedback(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION merchant_delete_feedback(uuid) TO authenticated;
