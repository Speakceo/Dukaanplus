import { QrCode, Smartphone, Gift, Wallet, ScanLine, Bell, TrendingUp, ArrowRight } from 'lucide-react';
import { useHashRoute } from '@/lib/router';

export function HowItWorksPage() {
  const { navigate } = useHashRoute();
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <h1 className="display text-4xl lg:text-5xl text-balance">How DUKAAN+ works</h1>
          <p className="mt-4 text-lg text-navy-500">From scan to reward in under 30 seconds. No app install required for customers.</p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-narrow px-4 sm:px-6 lg:px-8">
          <div className="space-y-8">
            {[
              { icon: QrCode, title: 'Merchant creates a programme', desc: 'A business owner registers on DUKAAN+, configures their loyalty programme — points per rupee, stamp cards, or visit-based rewards — and gets a branded QR code instantly. No technical setup required.' },
              { icon: ScanLine, title: 'Customer scans the QR code', desc: 'A customer scans the QR code displayed at the counter using their phone camera. This opens a mobile web registration page — no app install needed.' },
              { icon: Smartphone, title: 'OTP verification & instant join', desc: "The customer verifies their phone number with a one-time password, optionally enters their name and birthday, and instantly joins the merchant's loyalty programme." },
              { icon: Wallet, title: 'Card added to wallet', desc: "The customer's loyalty card appears in their DUKAAN+ wallet. They can add it to Apple Wallet or Google Wallet with one tap for quick access." },
              { icon: Gift, title: 'Earn on every visit', desc: "When the customer makes a purchase, the merchant enters the amount or scans the customer's QR. Points, stamps or visits are tracked automatically with an immutable ledger." },
              { icon: Bell, title: 'Personalised offers', desc: 'Eligible customers receive relevant offers — birthday rewards, win-back campaigns, nearby geofence notifications — through their preferred channel.' },
              { icon: TrendingUp, title: 'Redeem & return', desc: 'The customer redeems a reward using a secure one-time code. The merchant verifies it at the counter. The customer returns, and retention goes up.' },
            ].map((step, i) => (
              <div key={step.title} className="flex gap-5">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-mint-100 flex items-center justify-center">
                    <step.icon className="w-6 h-6 text-mint-600" />
                  </div>
                  {i < 6 && <div className="w-px h-full bg-navy-100 mx-auto mt-2" />}
                </div>
                <div className="pb-6">
                  <h3 className="text-lg font-semibold text-navy-800">{step.title}</h3>
                  <p className="mt-1.5 text-navy-500 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 card p-6 bg-navy-50 border-navy-100 text-center">
            <h3 className="text-lg font-bold text-navy-800">Ready to get started?</h3>
            <p className="mt-1 text-navy-400">Launch your loyalty programme in minutes.</p>
            <button onClick={() => navigate('/signup')} className="mt-4 btn-primary">
              Start free trial <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
