import { Wallet, QrCode, Gift, MapPin, Bell, ShieldCheck, Smartphone, ArrowRight, Star, CheckCircle2 } from 'lucide-react';
import { useHashRoute } from '@/lib/router';
import { PhoneShowcase } from '@/components/public/PhoneShowcase';

export function ForCustomersPage() {
  const { navigate } = useHashRoute();
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 max-w-3xl">
          <h1 className="display text-4xl lg:text-5xl text-balance">One place for all your rewards.</h1>
          <p className="mt-4 text-lg text-navy-500">No more lost punch cards or forgotten loyalty apps. DUKAAN+ puts every business's rewards in one wallet on your phone.</p>
          <button onClick={() => navigate('/app/wallet')} className="mt-6 btn-primary btn-lg">
            Open your wallet <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan">
          <div className="grid lg:grid-cols-[1fr_auto] gap-10 items-center">
            <div>
              <div className="heading-gap max-w-3xl">
                <p className="text-sm font-semibold text-violet-600 tracking-wide mb-2">Your wallet</p>
                <h2 className="text-3xl lg:text-4xl font-extrabold text-navy-800 tracking-tight text-balance">One wallet. Every business you love.</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-x-8">
                {[
                  { icon: QrCode, title: 'Scan & join instantly', desc: "Scan a merchant's QR code, verify your phone with OTP, and you're in. No app install, no forms to fill." },
                  { icon: Wallet, title: 'All your cards in one place', desc: "Every loyalty card from every business you've joined — points, stamps, memberships and coupons — in one wallet." },
                  { icon: Gift, title: 'Earn & redeem easily', desc: 'Earn points or stamps on every visit. Redeem rewards with a secure one-time code the merchant verifies.' },
                  { icon: Smartphone, title: 'Apple & Google Wallet', desc: 'Add any loyalty card to Apple Wallet or Google Wallet with one tap. Your balance updates automatically.' },
                  { icon: MapPin, title: 'Nearby offers', desc: 'Discover offers from businesses near you. Opt in to location-based notifications — or keep them off. Your choice.' },
                  { icon: ShieldCheck, title: 'Privacy controls', desc: 'Your data is yours. Control what you share, revoke consent anytime, export your data or request deletion.' },
                ].map((feat) => (
                  <div key={feat.title} className="py-5 border-b border-navy-100">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center flex-shrink-0">
                        <feat.icon className="w-5 h-5 text-violet-600" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-navy-800">{feat.title}</h3>
                        <p className="mt-1 text-sm text-navy-400 leading-relaxed">{feat.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden lg:block">
              <PhoneShowcase screen="card" caption="Points, tier progress and rewards for each business" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy-800 bg-grid-navy section-tight">
        <div className="container-dukaan text-center max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl lg:text-3xl font-extrabold text-white text-balance">Ready to start collecting?</h2>
          <p className="mt-3 text-navy-200">Open your DUKAAN+ wallet and scan your first QR code today.</p>
          <button onClick={() => navigate('/app/wallet')} className="mt-5 btn-primary btn-lg">
            Open wallet <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
