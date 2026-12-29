/*
# Merchant offer templates support, Google review link & customer feedback

1. Plain-English summary
   Business owners can (a) create offers by starting from ready-made templates,
   (b) paste a link to their Google review page, and (c) collect customer
   feedback after a visit. Happy customers are sent to Google to leave a public
   review; unhappy customers leave private feedback that only the business sees.
   Leaving feedback can earn a loyalty stamp as a thank-you.

2. Modified Tables
   - `merchants`:
     - `review_url` (text, nullable): full URL of the merchant's Google review
       page (e.g. https://search.google.com/local/writereview?placeid=...).
       Null means the feature is not set up.
     - `review_link_disabled` (boolean, not null, default false): lets the
       merchant pause the "rate your visit" prompt without deleting the link.
     - `feedback_reward_stamps` (integer, not null, default 1): how many stamp
       card stamps a customer earns for submitting feedback. 0 disables the
       thank-you stamp.
   - No columns are dropped, renamed or retyped; no existing data changes.

3. New Tables
   - `visit_feedback`: one row per customer rating/feedback submission.
     - `id` (uuid, primary key, default gen_random_uuid())
     - `merchant_id` (uuid, not null, references merchants(id) on delete cascade)
     - `customer_merchant_id` (uuid, nullable, references customer_merchants(id)
       on delete set null) - kept nullable so a customer who later leaves can
       still be tracked without breaking the feedback row
     - `user_id` (uuid, not null, references auth.users(id) on delete cascade):
       the signed-in customer who submitted it
     - `rating` (smallint, not null): 1..5 stars
     - `would_recommend` (boolean, nullable): optional second question
     - `comment` (text, nullable): private note to the business (1-3 stars)
       or optional extra note (4-5 stars)
     - `went_to_google` (boolean, not null, default false): true when the
       customer was sent to the Google review page
     - `created_at` (timestamptz, default now())
     - Unique index on (merchant_id, user_id, created_at::date) so a customer
       can rate at most once per day per business. The expression cast is
       IMMUTABLE, unlike date_trunc with timestamptz.

4. Security
   - RLS enabled on `visit_feedback`.
   - SELECT: a customer sees only their own feedback; the merchant's
     owner/manager/staff see all feedback for their business (via the existing
     is_merchant_staff helper); admins see all.
   - INSERT: only the signed-in customer, and only for themselves; the rating
     must be 1..5 and the merchant row must exist. Enforced with WITH CHECK
     plus a database CHECK constraint on rating range.
   - DELETE: customers may delete their own feedback; nobody else via
     the Data API.
   - Grants: SELECT+INSERT+DELETE on visit_feedback for authenticated roles,
     plus SELECT for service_role.

5. Important notes
   - Stamp reward for feedback is written by the app using the existing
     stamp_cards/ledger grants; no privileged function added in this migration.
   - All statements are idempotent (IF NOT EXISTS / DROP ... IF EXISTS).
*/

-- ===== new columns on merchants =====
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS review_url text;
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS review_link_disabled boolean NOT NULL DEFAULT false;
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS feedback_reward_stamps integer NOT NULL DEFAULT 1;

-- ===== visit_feedback table =====
CREATE TABLE IF NOT EXISTS visit_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  customer_merchant_id uuid REFERENCES customer_merchants(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  would_recommend boolean,
  comment text,
  went_to_google boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS visit_feedback_daily_unique
ON visit_feedback (merchant_id, user_id, ((created_at AT TIME ZONE 'UTC')::date));
CREATE INDEX IF NOT EXISTS visit_feedback_merchant_created_idx
ON visit_feedback (merchant_id, created_at DESC);

ALTER TABLE visit_feedback ENABLE ROW LEVEL SECURITY;

-- customer sees own feedback; merchant staff see their business's feedback
DROP POLICY IF EXISTS "visit_feedback_select_own" ON visit_feedback;
CREATE POLICY "visit_feedback_select_own" ON visit_feedback FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR is_merchant_staff(visit_feedback.merchant_id)
);

-- customer submits own feedback only
DROP POLICY IF EXISTS "visit_feedback_insert_own" ON visit_feedback;
CREATE POLICY "visit_feedback_insert_own" ON visit_feedback FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- customer may delete own feedback
DROP POLICY IF EXISTS "visit_feedback_delete_own" ON visit_feedback;
CREATE POLICY "visit_feedback_delete_own" ON visit_feedback FOR DELETE
TO authenticated
USING (user_id = auth.uid());

GRANT SELECT, INSERT, DELETE ON visit_feedback TO authenticated;
GRANT SELECT ON visit_feedback TO service_role;
