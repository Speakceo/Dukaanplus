import { Store, QrCode, Users, Gift, BarChart3, Bell, MapPin, Sparkles, Wallet, Settings, ArrowRight, Check, Star } from 'lucide-react';
import { useHashRoute } from '@/lib/router';

export function ForBusinessesPage() {
  const { navigate } = useHashRoute();
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 max-w-3xl">
          <h1 className="display text-4xl lg:text-5xl text-balance">Turn more customers into regulars.</h1>
          <p className="mt-4 text-lg text-navy-500">Launch a rewards programme in minutes. No technical knowledge needed. Works for any business, from a local cafe to a national franchise.</p>
          <button onClick={() => navigate('/signup')} className="mt-6 btn-primary btn-lg">
            Start your free trial <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan">
          <div className="heading-gap max-w-3xl">
            <p className="text-sm font-semibold text-mint-600 tracking-wide mb-2">Platform</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-navy-800 tracking-tight text-balance">Everything a loyalty programme needs, out of the box.</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-8">
            {[
              { icon: QrCode, title: 'Branded QR codes', desc: 'Generate QR codes for each branch. Customers scan and join instantly — no app install needed.' },
              { icon: Users, title: 'Customer CRM', desc: 'Full customer profiles with visit history, spend, preferences, tier and engagement score.' },
              { icon: Gift, title: 'Loyalty rules engine', desc: 'Points per rupee, stamp cards, visit-based rewards, tiered memberships, referrals and more.' },
              { icon: BarChart3, title: 'Analytics dashboard', desc: 'Total customers, retention, revenue attributed to campaigns, branch comparisons and cohort analysis.' },
              { icon: Bell, title: 'Campaign automation', desc: 'Birthday campaigns, welcome journeys, win-backs, expiry reminders via WhatsApp, email and push.' },
              { icon: MapPin, title: 'Geofencing', desc: 'Location-based offers with circular geofences, dwell time, cooldowns and branch-specific campaigns.' },
              { icon: Sparkles, title: 'AI assistant', desc: "Ask which customers haven't visited in 30 days, who's likely to churn, which campaign to run next." },
              { icon: Wallet, title: 'Apple & Google Wallet', desc: 'Generate real .pkpass files and Google Wallet objects with live balance synchronisation.' },
              { icon: Settings, title: 'Staff & roles', desc: 'Multiple branches, staff management with owner/manager/staff roles and permissions.' },
            ].map((feat, i) => (
              <div key={feat.title} className="py-6 border-b border-navy-100">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-mint-50 border border-mint-100 flex items-center justify-center flex-shrink-0">
                    <feat.icon className="w-5 h-5 text-mint-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-navy-800">{feat.title}</h3>
                    <p className="mt-1.5 text-sm text-navy-400 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white section-pad">
        <div className="container-dukaan">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="heading-gap max-w-xl">
                <p className="text-sm font-semibold text-mint-600 tracking-wide mb-2">Why businesses switch</p>
                <h2 className="text-3xl lg:text-4xl font-extrabold text-navy-800 tracking-tight text-balance">Run by owners, loved by regulars.</h2>
              </div>
              <div className="space-y-4">
                {[
                  { icon: QrCode, title: 'Set up in minutes', desc: 'Pick a template, brand your card, print your counter QR. Your programme is live the same day.' },
                  { icon: Users, title: 'Know your regulars', desc: 'See visit frequency, spend and churn risk for every customer — automatically, no spreadsheets.' },
                  { icon: Star, title: 'Grow visit frequency', desc: 'Streaks, birthday rewards and win-back campaigns bring customers back more often.' },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-4 pb-4 border-b border-navy-100 last:border-0">
                    <div className="w-10 h-10 rounded-xl bg-mint-50 border border-mint-100 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-mint-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-800">{item.title}</h3>
                      <p className="mt-1 text-sm text-navy-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <img src="/photo-salon-owner.webp" alt="Salon owner checking her DUKAAN+ dashboard" className="w-full rounded-3xl shadow-navy-lg object-cover" style={{ maxHeight: 460 }} />
              <p className="mt-3 text-xs text-navy-400 text-center">Owners check daily footfall, new members and campaign results from one dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white section-pad border-t border-navy-100">
        <div className="container-narrow px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl lg:text-3xl font-extrabold text-navy-800 text-center heading-gap">What you get</h2>
          <div className="grid md:grid-cols-2 gap-x-6 gap-y-2.5">
            {[
              'Digital stamp cards with custom goals',
              'Points-per-rupee with expiry rules',
              'VIP & tiered memberships with benefits',
              'Visit-based rewards and streaks',
              'Birthday & anniversary campaigns',
              'Referral programme with bonus points',
              'Coupons, vouchers and promotional credits',
              'Prepaid packages and gift cards',
              'Multi-branch support with comparison analytics',
              'Customer segmentation and targeting',
              'QR scanner with manual fallback',
              'Immutable transaction ledger',
              'Idempotent transactions prevent double-spending',
              'Secure one-time redemption codes',
              'WhatsApp Business API integration',
              'Apple Wallet & Google Wallet passes',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 py-1.5">
                <div className="w-5 h-5 rounded-full bg-mint-100 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-mint-600" />
                </div>
                <span className="text-sm text-navy-700">{item}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <button onClick={() => navigate('/pricing')} className="btn-primary btn-lg">
              See pricing <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
