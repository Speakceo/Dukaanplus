import { Handshake, TrendingUp, Users, Percent, ArrowRight, Check, Award } from 'lucide-react';
import { useHashRoute } from '@/lib/router';

export function PartnersPage() {
  const { navigate } = useHashRoute();
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 max-w-3xl">
          <h1 className="display text-4xl lg:text-5xl text-balance">Become a DUKAAN+ partner</h1>
          <p className="mt-4 text-lg text-navy-500">Earn recurring revenue by helping businesses in your city go digital. Bring merchants onboard, manage your portfolio and grow your agency.</p>
          <button onClick={() => navigate('/signup')} className="mt-6 btn-primary btn-lg">
            Apply to become a partner <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan">
          <div className="heading-gap max-w-3xl">
            <p className="text-sm font-semibold text-mint-600 tracking-wide mb-2">Why partner with DUKAAN+</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-navy-800 tracking-tight text-balance">Recurring revenue for connecting your city.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-x-8">
            {[
              { icon: Percent, title: 'Recurring commission', desc: 'Earn 15% recurring commission on every merchant you bring onboard, for as long as they stay a DUKAAN+ customer.' },
              { icon: Users, title: 'Manage your portfolio', desc: 'Track all your merchant accounts, their subscription status and your commission earnings in one dashboard.' },
              { icon: TrendingUp, title: 'Sales tools', desc: 'Branded sales material, referral codes, lead tracking and demo links to help you close faster.' },
            ].map((feat) => (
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

      <section className="bg-white section-pad">
        <div className="container-narrow px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl lg:text-3xl font-extrabold text-navy-800">How the partner programme works</h2>
              <div className="mt-5 space-y-4">
                {[
                  { icon: Handshake, title: 'Register your agency', desc: 'Sign up as a partner and get your unique referral code.' },
                  { icon: Users, title: 'Create merchant leads', desc: 'Add businesses in your network. Track them from lead to onboarded.' },
                  { icon: Award, title: 'Onboard merchants', desc: 'Help businesses set up their loyalty programme on DUKAAN+.' },
                  { icon: Percent, title: 'Earn recurring commission', desc: 'Get 15% of every payment, every month, for as long as they stay.' },
                ].map((step, i) => (
                  <div key={step.title} className="flex gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center flex-shrink-0">
                      <step.icon className="w-5 h-5 text-navy-600" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-mint-600">Step {i + 1}</div>
                      <h3 className="font-bold text-navy-800">{step.title}</h3>
                      <p className="text-sm text-navy-400">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card-dark p-7">
              <h3 className="text-lg font-bold text-white">Partner benefits</h3>
              <ul className="mt-4 space-y-2.5">
                {['15% recurring commission', 'Custom referral codes', 'Lead management dashboard', 'Commission tracking & payouts', 'Branded sales material', 'Priority support channel', 'Quarterly performance bonuses', 'Co-marketing opportunities'].map((b) => (
                  <li key={b} className="flex items-center gap-2.5 text-sm text-navy-200">
                    <Check className="w-4 h-4 text-mint-400 flex-shrink-0" /> {b}
                  </li>
                ))}
              </ul>
              <button onClick={() => navigate('/signup')} className="mt-5 btn-primary w-full">
                Apply now <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
