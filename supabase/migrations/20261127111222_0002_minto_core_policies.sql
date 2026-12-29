/*
# MINTO Core Schema — Policies & Grants (Part 2)

Adds RLS policies and grants to all tables created in Part 1.
Policies are tenant-scoped: merchant data is accessible only to that merchant's staff,
customer data only to the customer, partner data only to the partner, admin data to admins.
The public website can read active merchants and plans (anon access).
*/

-- ========== profiles ==========
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ========== merchants ==========
GRANT SELECT, INSERT, UPDATE ON merchants TO authenticated, anon;
DROP POLICY IF EXISTS "merchants_public_read" ON merchants;
CREATE POLICY "merchants_public_read" ON merchants FOR SELECT TO anon, authenticated USING (status IN ('trial','active'));
DROP POLICY IF EXISTS "merchants_staff_read" ON merchants;
CREATE POLICY "merchants_staff_read" ON merchants FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = merchants.id AND staff.user_id = auth.uid())
  OR partner_id IN (SELECT id FROM partners WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "merchants_owner_insert" ON merchants;
CREATE POLICY "merchants_owner_insert" ON merchants FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('merchant_owner','partner','admin'))
);
DROP POLICY IF EXISTS "merchants_staff_update" ON merchants;
CREATE POLICY "merchants_staff_update" ON merchants FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = merchants.id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = merchants.id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== branches ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON branches TO authenticated;
DROP POLICY IF EXISTS "branches_read" ON branches;
CREATE POLICY "branches_read" ON branches FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = branches.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "branches_write" ON branches;
CREATE POLICY "branches_write" ON branches FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = branches.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = branches.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== staff ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON staff TO authenticated;
DROP POLICY IF EXISTS "staff_read" ON staff;
CREATE POLICY "staff_read" ON staff FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff s2 WHERE s2.merchant_id = staff.merchant_id AND s2.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "staff_insert" ON staff;
CREATE POLICY "staff_insert" ON staff FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM staff s2 WHERE s2.merchant_id = staff.merchant_id AND s2.user_id = auth.uid() AND s2.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "staff_update" ON staff;
CREATE POLICY "staff_update" ON staff FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM staff s2 WHERE s2.merchant_id = staff.merchant_id AND s2.user_id = auth.uid() AND s2.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff s2 WHERE s2.merchant_id = staff.merchant_id AND s2.user_id = auth.uid() AND s2.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "staff_delete" ON staff;
CREATE POLICY "staff_delete" ON staff FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM staff s2 WHERE s2.merchant_id = staff.merchant_id AND s2.user_id = auth.uid() AND s2.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== loyalty_programs ==========
GRANT SELECT, INSERT, UPDATE ON loyalty_programs TO authenticated;
DROP POLICY IF EXISTS "lp_read" ON loyalty_programs;
CREATE POLICY "lp_read" ON loyalty_programs FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.merchant_id = loyalty_programs.merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "lp_write" ON loyalty_programs;
CREATE POLICY "lp_write" ON loyalty_programs FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== loyalty_rules ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON loyalty_rules TO authenticated;
DROP POLICY IF EXISTS "lr_read" ON loyalty_rules;
CREATE POLICY "lr_read" ON loyalty_rules FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM loyalty_programs WHERE loyalty_programs.id = loyalty_rules.program_id
    AND EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid()))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "lr_write" ON loyalty_rules;
CREATE POLICY "lr_write" ON loyalty_rules FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM loyalty_programs WHERE loyalty_programs.id = loyalty_rules.program_id
    AND EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager')))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM loyalty_programs WHERE loyalty_programs.id = loyalty_rules.program_id
    AND EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = loyalty_programs.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager')))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== memberships ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON memberships TO authenticated;
DROP POLICY IF EXISTS "memberships_read" ON memberships;
CREATE POLICY "memberships_read" ON memberships FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = memberships.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.merchant_id = memberships.merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "memberships_write" ON memberships;
CREATE POLICY "memberships_write" ON memberships FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = memberships.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = memberships.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== customer_merchants ==========
GRANT SELECT, INSERT, UPDATE ON customer_merchants TO authenticated;
DROP POLICY IF EXISTS "cm_read" ON customer_merchants;
CREATE POLICY "cm_read" ON customer_merchants FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = customer_merchants.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "cm_insert" ON customer_merchants;
CREATE POLICY "cm_insert" ON customer_merchants FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "cm_update" ON customer_merchants;
CREATE POLICY "cm_update" ON customer_merchants FOR UPDATE TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = customer_merchants.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);

-- ========== wallets ==========
GRANT SELECT, UPDATE ON wallets TO authenticated;
DROP POLICY IF EXISTS "wallets_read" ON wallets;
CREATE POLICY "wallets_read" ON wallets FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = wallets.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM customer_merchants JOIN staff ON staff.merchant_id = customer_merchants.merchant_id
    WHERE customer_merchants.id = wallets.customer_merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "wallets_update" ON wallets;
CREATE POLICY "wallets_update" ON wallets FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM customer_merchants JOIN staff ON staff.merchant_id = customer_merchants.merchant_id
    WHERE customer_merchants.id = wallets.customer_merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (balance >= 0);

-- ========== ledger ==========
GRANT SELECT, INSERT ON ledger TO authenticated;
DROP POLICY IF EXISTS "ledger_read" ON ledger;
CREATE POLICY "ledger_read" ON ledger FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = ledger.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = ledger.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "ledger_insert" ON ledger;
CREATE POLICY "ledger_insert" ON ledger FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = ledger.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = ledger.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== stamp_cards ==========
GRANT SELECT, INSERT, UPDATE ON stamp_cards TO authenticated;
DROP POLICY IF EXISTS "sc_read" ON stamp_cards;
CREATE POLICY "sc_read" ON stamp_cards FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = stamp_cards.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = stamp_cards.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "sc_write" ON stamp_cards;
CREATE POLICY "sc_write" ON stamp_cards FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = stamp_cards.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = stamp_cards.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);

-- ========== rewards ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON rewards TO authenticated;
DROP POLICY IF EXISTS "rewards_read" ON rewards;
CREATE POLICY "rewards_read" ON rewards FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = rewards.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.merchant_id = rewards.merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "rewards_write" ON rewards;
CREATE POLICY "rewards_write" ON rewards FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = rewards.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = rewards.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== redemptions ==========
GRANT SELECT, INSERT, UPDATE ON redemptions TO authenticated;
DROP POLICY IF EXISTS "redemptions_read" ON redemptions;
CREATE POLICY "redemptions_read" ON redemptions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = redemptions.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = redemptions.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "redemptions_insert" ON redemptions;
CREATE POLICY "redemptions_insert" ON redemptions FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = redemptions.customer_merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "redemptions_update" ON redemptions;
CREATE POLICY "redemptions_update" ON redemptions FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = redemptions.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.id = redemptions.customer_merchant_id AND customer_merchants.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);

-- ========== coupons ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON coupons TO authenticated;
DROP POLICY IF EXISTS "coupons_read" ON coupons;
CREATE POLICY "coupons_read" ON coupons FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupons.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.merchant_id = coupons.merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "coupons_write" ON coupons;
CREATE POLICY "coupons_write" ON coupons FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupons.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupons.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== coupon_issues ==========
GRANT SELECT, INSERT, UPDATE ON coupon_issues TO authenticated;
DROP POLICY IF EXISTS "ci_read" ON coupon_issues;
CREATE POLICY "ci_read" ON coupon_issues FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupon_issues.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "ci_insert" ON coupon_issues;
CREATE POLICY "ci_insert" ON coupon_issues FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupon_issues.merchant_id AND staff.user_id = auth.uid())
  OR user_id = auth.uid()
);
DROP POLICY IF EXISTS "ci_update" ON coupon_issues;
CREATE POLICY "ci_update" ON coupon_issues FOR UPDATE TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = coupon_issues.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);

-- ========== campaigns ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON campaigns TO authenticated;
DROP POLICY IF EXISTS "campaigns_read" ON campaigns;
CREATE POLICY "campaigns_read" ON campaigns FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = campaigns.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "campaigns_write" ON campaigns;
CREATE POLICY "campaigns_write" ON campaigns FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = campaigns.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = campaigns.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== geofences ==========
GRANT SELECT, INSERT, UPDATE, DELETE ON geofences TO authenticated;
DROP POLICY IF EXISTS "geofences_read" ON geofences;
CREATE POLICY "geofences_read" ON geofences FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = geofences.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR EXISTS (SELECT 1 FROM customer_merchants WHERE customer_merchants.merchant_id = geofences.merchant_id AND customer_merchants.user_id = auth.uid())
);
DROP POLICY IF EXISTS "geofences_write" ON geofences;
CREATE POLICY "geofences_write" ON geofences FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = geofences.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = geofences.merchant_id AND staff.user_id = auth.uid() AND staff.role IN ('owner','manager'))
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== geofence_events ==========
GRANT SELECT, INSERT ON geofence_events TO authenticated;
DROP POLICY IF EXISTS "ge_read" ON geofence_events;
CREATE POLICY "ge_read" ON geofence_events FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = geofence_events.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "ge_insert" ON geofence_events;
CREATE POLICY "ge_insert" ON geofence_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ========== notifications ==========
GRANT SELECT, INSERT, UPDATE ON notifications TO authenticated;
DROP POLICY IF EXISTS "notif_read" ON notifications;
CREATE POLICY "notif_read" ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "notif_insert" ON notifications;
CREATE POLICY "notif_insert" ON notifications FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notif_update" ON notifications;
CREATE POLICY "notif_update" ON notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== consent_records ==========
GRANT SELECT, INSERT, UPDATE ON consent_records TO authenticated;
DROP POLICY IF EXISTS "consent_read" ON consent_records;
CREATE POLICY "consent_read" ON consent_records FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "consent_insert" ON consent_records;
CREATE POLICY "consent_insert" ON consent_records FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "consent_update" ON consent_records;
CREATE POLICY "consent_update" ON consent_records FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ========== referrals ==========
GRANT SELECT, INSERT, UPDATE ON referrals TO authenticated;
DROP POLICY IF EXISTS "referrals_read" ON referrals;
CREATE POLICY "referrals_read" ON referrals FOR SELECT TO authenticated USING (
  referrer_id = auth.uid() OR referred_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = referrals.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "referrals_insert" ON referrals;
CREATE POLICY "referrals_insert" ON referrals FOR INSERT TO authenticated WITH CHECK (referrer_id = auth.uid());
DROP POLICY IF EXISTS "referrals_update" ON referrals;
CREATE POLICY "referrals_update" ON referrals FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = referrals.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);

-- ========== transactions ==========
GRANT SELECT, INSERT ON transactions TO authenticated;
DROP POLICY IF EXISTS "txn_read" ON transactions;
CREATE POLICY "txn_read" ON transactions FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = transactions.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "txn_insert" ON transactions;
CREATE POLICY "txn_insert" ON transactions FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = transactions.merchant_id AND staff.user_id = auth.uid())
  OR user_id = auth.uid()
);

-- ========== plans ==========
GRANT SELECT ON plans TO anon, authenticated;
DROP POLICY IF EXISTS "plans_read" ON plans;
CREATE POLICY "plans_read" ON plans FOR SELECT TO anon, authenticated USING (true);

-- ========== subscriptions ==========
GRANT SELECT, INSERT, UPDATE ON subscriptions TO authenticated;
DROP POLICY IF EXISTS "subs_read" ON subscriptions;
CREATE POLICY "subs_read" ON subscriptions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = subscriptions.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "subs_write" ON subscriptions;
CREATE POLICY "subs_write" ON subscriptions FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = subscriptions.merchant_id AND staff.user_id = auth.uid() AND staff.role = 'owner')
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = subscriptions.merchant_id AND staff.user_id = auth.uid() AND staff.role = 'owner')
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== invoices ==========
GRANT SELECT, INSERT, UPDATE ON invoices TO authenticated;
DROP POLICY IF EXISTS "invoices_read" ON invoices;
CREATE POLICY "invoices_read" ON invoices FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = invoices.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "invoices_write" ON invoices;
CREATE POLICY "invoices_write" ON invoices FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = invoices.merchant_id AND staff.user_id = auth.uid() AND staff.role = 'owner')
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = invoices.merchant_id AND staff.user_id = auth.uid() AND staff.role = 'owner')
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== partners ==========
GRANT SELECT, INSERT, UPDATE ON partners TO authenticated;
DROP POLICY IF EXISTS "partners_read" ON partners;
CREATE POLICY "partners_read" ON partners FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "partners_insert" ON partners;
CREATE POLICY "partners_insert" ON partners FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "partners_update" ON partners;
CREATE POLICY "partners_update" ON partners FOR UPDATE TO authenticated USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== partner_referrals ==========
GRANT SELECT, INSERT, UPDATE ON partner_referrals TO authenticated;
DROP POLICY IF EXISTS "pr_read" ON partner_referrals;
CREATE POLICY "pr_read" ON partner_referrals FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM partners WHERE partners.id = partner_referrals.partner_id AND partners.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "pr_write" ON partner_referrals;
CREATE POLICY "pr_write" ON partner_referrals FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM partners WHERE partners.id = partner_referrals.partner_id AND partners.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (
  EXISTS (SELECT 1 FROM partners WHERE partners.id = partner_referrals.partner_id AND partners.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== commissions ==========
GRANT SELECT ON commissions TO authenticated;
DROP POLICY IF EXISTS "comm_read" ON commissions;
CREATE POLICY "comm_read" ON commissions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM partners WHERE partners.id = commissions.partner_id AND partners.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ========== audit_events ==========
GRANT SELECT, INSERT ON audit_events TO authenticated;
DROP POLICY IF EXISTS "audit_read" ON audit_events;
CREATE POLICY "audit_read" ON audit_events FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = audit_events.merchant_id AND staff.user_id = auth.uid() AND staff.role = 'owner')
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  OR actor_id = auth.uid()
);
DROP POLICY IF EXISTS "audit_insert" ON audit_events;
CREATE POLICY "audit_insert" ON audit_events FOR INSERT TO authenticated WITH CHECK (true);

-- ========== support_tickets ==========
GRANT SELECT, INSERT, UPDATE ON support_tickets TO authenticated;
DROP POLICY IF EXISTS "st_read" ON support_tickets;
CREATE POLICY "st_read" ON support_tickets FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR assigned_to = auth.uid()
  OR EXISTS (SELECT 1 FROM staff WHERE staff.merchant_id = support_tickets.merchant_id AND staff.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
DROP POLICY IF EXISTS "st_insert" ON support_tickets;
CREATE POLICY "st_insert" ON support_tickets FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "st_update" ON support_tickets;
CREATE POLICY "st_update" ON support_tickets FOR UPDATE TO authenticated USING (
  user_id = auth.uid()
  OR assigned_to = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
) WITH CHECK (true);