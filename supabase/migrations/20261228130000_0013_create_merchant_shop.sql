-- First-shop onboarding: staff_insert required an existing owner row, so new
-- merchants could never attach themselves. One SECURITY DEFINER write does
-- merchant + owner staff + programme + branch + trial together.

CREATE OR REPLACE FUNCTION create_merchant_shop(
  p_name text,
  p_slug text,
  p_tagline text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_industry text DEFAULT 'cafe',
  p_brand_color text DEFAULT '#65D6B0',
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_program_type text DEFAULT 'points',
  p_points_per_rupee numeric DEFAULT 1,
  p_points_label text DEFAULT 'points',
  p_stamp_goal int DEFAULT 10,
  p_stamp_reward text DEFAULT 'Free item'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slug text;
  v_merchant merchants%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to create a shop';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('merchant_owner', 'merchant_staff', 'admin')
  ) THEN
    RAISE EXCEPTION 'Only a business owner can create a shop';
  END IF;

  v_slug := lower(regexp_replace(coalesce(nullif(trim(p_slug), ''), p_name), '[^a-z0-9]+', '-', 'g'));
  v_slug := trim(both '-' from v_slug);
  IF v_slug IS NULL OR v_slug = '' THEN
    v_slug := 'shop';
  END IF;
  IF EXISTS (SELECT 1 FROM merchants WHERE slug = v_slug) THEN
    v_slug := v_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  END IF;

  INSERT INTO merchants (
    name, slug, tagline, description, industry, brand_color, email, phone,
    status, plan_id, trial_ends_at
  ) VALUES (
    p_name, v_slug, p_tagline, p_description, coalesce(p_industry, 'cafe'),
    coalesce(p_brand_color, '#65D6B0'), p_email, p_phone,
    'trial', 'starter', now() + interval '3 days'
  ) RETURNING * INTO v_merchant;

  INSERT INTO staff (merchant_id, user_id, role, accepted_at)
  VALUES (v_merchant.id, auth.uid(), 'owner', now());

  INSERT INTO loyalty_programs (
    merchant_id, name, type, points_per_rupee, points_label, stamp_goal, stamp_reward, is_active
  ) VALUES (
    v_merchant.id,
    p_name || ' Loyalty',
    coalesce(p_program_type, 'points'),
    coalesce(p_points_per_rupee, 1),
    coalesce(p_points_label, 'points'),
    coalesce(p_stamp_goal, 10),
    coalesce(p_stamp_reward, 'Free item'),
    true
  );

  INSERT INTO branches (merchant_id, name)
  VALUES (v_merchant.id, 'Main branch');

  INSERT INTO subscriptions (
    merchant_id, plan_id, billing_cycle, status, current_period_end
  ) VALUES (
    v_merchant.id, 'starter', 'monthly', 'trial', now() + interval '3 days'
  );

  RETURN jsonb_build_object('id', v_merchant.id, 'slug', v_merchant.slug);
END;
$$;

REVOKE EXECUTE ON FUNCTION create_merchant_shop(text, text, text, text, text, text, text, text, text, numeric, text, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_merchant_shop(text, text, text, text, text, text, text, text, text, numeric, text, int, text) TO authenticated;
