/*
# Fix staff RLS recursion + demo merchant for QR demo

## 1. Problem
Every `staff` policy queried the `staff` table itself (e.g. staff_insert checked
"caller is owner/manager" by selecting from staff). Postgres detects this self-reference
during policy evaluation and aborts the statement with:
"infinite recursion detected in policy for relation staff".
This broke merchant onboarding, join flows, and any query touching merchant-scoped data.

## 2. Fix
Replace self-referencing staff policies with a SECURITY DEFINER helper
`is_merchant_staff(p_merchant uuid, p_roles text[])` that runs as table owner and checks
membership safely without re-triggering the staff policies. It grants access when the
caller is staff of that merchant (optionally restricted to given roles) or a platform admin.

## 3. Security notes
- `is_merchant_staff` is SECURITY DEFINER but read-only (SELECTs only) and STABLE.
- EXECUTE revoked from PUBLIC/anon, granted to authenticated only.
- staff policies remain tenant-scoped: admins manage all, staff see co-members,
  everyone reads their own staff row.
*/

CREATE OR REPLACE FUNCTION is_merchant_staff(p_merchant uuid, p_roles text[] DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM staff
    WHERE staff.merchant_id = p_merchant
      AND staff.user_id = auth.uid()
      AND (p_roles IS NULL OR staff.role = ANY (p_roles))
  ) OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  )
$$;

REVOKE EXECUTE ON FUNCTION is_merchant_staff(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_merchant_staff(uuid, text[]) TO authenticated;

-- ===== staff: replace self-referencing policies =====
DROP POLICY IF EXISTS "staff_read" ON staff;
CREATE POLICY "staff_read" ON staff FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR is_merchant_staff(staff.merchant_id)
);

DROP POLICY IF EXISTS "staff_insert" ON staff;
CREATE POLICY "staff_insert" ON staff FOR INSERT TO authenticated WITH CHECK (
  is_merchant_staff(staff.merchant_id, ARRAY['owner','manager'])
);

DROP POLICY IF EXISTS "staff_update" ON staff;
CREATE POLICY "staff_update" ON staff FOR UPDATE TO authenticated USING (
  is_merchant_staff(staff.merchant_id, ARRAY['owner','manager'])
) WITH CHECK (
  is_merchant_staff(staff.merchant_id, ARRAY['owner','manager'])
);

DROP POLICY IF EXISTS "staff_delete" ON staff;
CREATE POLICY "staff_delete" ON staff FOR DELETE TO authenticated USING (
  is_merchant_staff(staff.merchant_id, ARRAY['owner','manager'])
);
