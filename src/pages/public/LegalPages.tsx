export function PrivacyPage() {
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          <h1 className="display text-3xl lg:text-4xl">Privacy policy</h1>
          <p className="mt-2 text-navy-400">Last updated: November 2026</p>
        </div>
      </section>
      <section className="section-pad">
        <div className="container-dukaan max-w-3xl prose prose-navy">
          <div className="space-y-8 text-navy-600">
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">1. Our commitment</h2>
              <p className="text-sm leading-relaxed">DUKAAN+ Technologies Pvt. Ltd. ("DUKAAN+", "we", "us") is committed to protecting your privacy in accordance with the Digital Personal Data Protection Act, 2023 ("DPDP Act") and applicable Indian data protection laws. This policy explains what data we collect, how we use it, and the rights you have over it.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">2. Data we collect</h2>
              <p className="text-sm leading-relaxed">For customers: name, phone number, email (optional), date of birth (optional), and transaction history with businesses you join. For merchants: business details, staff information, and programme configuration. Location data is collected only with your explicit consent for nearby offers.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">3. How we use your data</h2>
              <ul className="text-sm space-y-2 list-disc pl-5">
                <li>To operate the loyalty programmes you participate in</li>
                <li>To send you rewards, offers and notifications (with your consent)</li>
                <li>To provide analytics to merchants about aggregate customer behaviour</li>
                <li>To improve our services and develop new features</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">4. Data sharing</h2>
              <p className="text-sm leading-relaxed">We never sell your personal data. Each merchant can only see data you share by joining their programme. We share aggregate, anonymised analytics. We may share data with processors (e.g., WhatsApp Business API, payment gateways) under strict data processing agreements.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">5. Your rights</h2>
              <ul className="text-sm space-y-2 list-disc pl-5">
                <li>Access: request a copy of your data</li>
                <li>Correction: update inaccurate information</li>
                <li>Deletion: request erasure of your data</li>
                <li>Consent withdrawal: revoke consent for any channel anytime</li>
                <li>Data portability: export your data in a standard format</li>
                <li>Grievance: contact our Data Protection Officer at privacy@dukaanplus.in</li>
              </ul>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">6. Data retention</h2>
              <p className="text-sm leading-relaxed">We retain your data for as long as your account is active or as needed to provide services. Transaction records are retained for 7 years as required by tax laws. You can request deletion at any time.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">7. Security</h2>
              <p className="text-sm leading-relaxed">We use encryption in transit (TLS 1.3) and at rest. Row-level security isolates each merchant's data. Access is logged and audited. Regular security reviews and penetration testing are conducted.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">8. Contact</h2>
              <p className="text-sm leading-relaxed">For privacy questions or to exercise your rights, email privacy@dukaanplus.in or write to: Data Protection Officer, DUKAAN+ Technologies Pvt. Ltd., Indiranagar, Bengaluru 560038.</p>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}

export function TermsPage() {
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          <h1 className="display text-3xl lg:text-4xl">Terms of service</h1>
          <p className="mt-2 text-navy-400">Last updated: November 2026</p>
        </div>
      </section>
      <section className="section-pad">
        <div className="container-dukaan max-w-3xl">
          <div className="space-y-8 text-navy-600">
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">1. Acceptance of terms</h2>
              <p className="text-sm leading-relaxed">By accessing or using DUKAAN+, you agree to be bound by these Terms. If you do not agree, do not use the service.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">2. Definitions</h2>
              <p className="text-sm leading-relaxed">"Platform" refers to DUKAAN+. "Merchant" refers to businesses using DUKAAN+ to run loyalty programmes. "Customer" refers to end users participating in loyalty programmes. "Partner" refers to agencies or resellers.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">3. Merchant obligations</h2>
              <ul className="text-sm space-y-2 list-disc pl-5">
                <li>Provide accurate business information</li>
                <li>Honour all rewards and redemptions issued through the platform</li>
                <li>Not misuse customer data outside of the loyalty programme context</li>
                <li>Maintain the confidentiality of API keys and credentials</li>
                <li>Comply with all applicable consumer protection and messaging regulations</li>
              </ul>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">4. Subscriptions & billing</h2>
              <p className="text-sm leading-relaxed">Merchant subscriptions are billed monthly or annually in advance. A 3-day free trial is available for new merchants. Plans can be upgraded or downgraded at any time. Refunds are governed by our cancellation policy. GST is applicable as per Indian tax laws.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">5. Acceptable use</h2>
              <p className="text-sm leading-relaxed">You agree not to: reverse engineer the platform, attempt to access other tenants' data, send unsolicited messages, create fraudulent accounts or transactions, or use the platform for any illegal activity.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">6. Wallet integrations</h2>
              <p className="text-sm leading-relaxed">Apple Wallet and Google Wallet integrations are provided subject to Apple's PassKit Terms and Google's Wallet API Terms respectively. DUKAAN+ is not responsible for platform-side changes that may affect pass functionality.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">7. Limitation of liability</h2>
              <p className="text-sm leading-relaxed">DUKAAN+ is provided "as is". To the maximum extent permitted by law, DUKAAN+ shall not be liable for indirect, incidental or consequential damages. Total liability shall not exceed the fees paid in the preceding 12 months.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">8. Governing law</h2>
              <p className="text-sm leading-relaxed">These terms are governed by the laws of India. Disputes shall be subject to the exclusive jurisdiction of courts in Bengaluru, Karnataka.</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-navy-800 mb-3">9. Contact</h2>
              <p className="text-sm leading-relaxed">For legal questions, email legal@dukaanplus.in.</p>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
