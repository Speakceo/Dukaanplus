import { useState, useEffect } from 'react';
import { Check, ArrowRight, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import type { Plan } from '@/lib/types';

export function PricingPage() {
  const { navigate } = useHashRoute();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('plans').select('*').order('sort_order').then(({ data }) => {
      setPlans((data as Plan[]) || []);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="display text-4xl lg:text-5xl text-balance">Simple, transparent pricing</h1>
          <p className="mt-4 text-lg text-navy-500 max-w-2xl mx-auto">Start free for 3 days. Pick a plan when you're ready. Cancel anytime.</p>
          <div className="mt-6 inline-flex items-center gap-1 bg-navy-100 rounded-full p-1">
            <button onClick={() => setAnnual(false)} className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${!annual ? 'bg-navy-800 text-navy-50' : 'text-navy-500'}`}>
              Monthly
            </button>
            <button onClick={() => setAnnual(true)} className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${annual ? 'bg-navy-800 text-navy-50' : 'text-navy-500'}`}>
              Annual <span className="text-xs opacity-70">save 17%</span>
            </button>
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-80" />)}
            </div>
          ) : plans.length === 0 ? (
            <div className="card p-8 text-center max-w-lg mx-auto">
              <p className="text-sm text-navy-500">Plans appear here once your project is connected. You can still start the 3-day trial and pick a plan in billing.</p>
              <button onClick={() => navigate('/signup')} className="btn-primary mt-4">Start free trial <ArrowRight className="w-4 h-4" /></button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch pt-4">
              {plans.map((plan) => {
                const price = annual ? plan.price_annual : plan.price_monthly;
                const isEnterprise = plan.id === 'enterprise';
                const isPopular = plan.id === 'growth';
                return (
                  <div key={plan.id} className={`card p-5 flex flex-col relative ${isPopular ? 'ring-2 ring-mint-400 shadow-mint' : 'opacity-95'}`}>
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 badge-mint badge px-3 py-1">
                        <Sparkles className="w-3 h-3" /> Most popular
                      </div>
                    )}
                    <h3 className="text-base font-bold text-navy-800">{plan.name}</h3>
                    <div className="mt-2">
                      {isEnterprise ? (
                        <p className="text-2xl font-extrabold text-navy-800">Custom</p>
                      ) : (
                        <>
                          <span className="text-2xl font-extrabold text-navy-800 tabular-nums">₹{price.toLocaleString('en-IN')}</span>
                          <span className="text-sm text-navy-400">/{annual ? 'year' : 'month'}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-navy-400">
                      {plan.max_branches === 999 ? 'Unlimited branches' : `${plan.max_branches} branch${plan.max_branches > 1 ? 'es' : ''}`} · {plan.max_customers >= 999999 ? 'Unlimited' : plan.max_customers.toLocaleString('en-IN')} customers
                    </p>
                    <ul className="mt-4 space-y-2 flex-1">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-navy-600">
                          <Check className="w-3.5 h-3.5 text-mint-500 flex-shrink-0 mt-0.5" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => navigate('/signup')}
                      className={`mt-5 w-full ${isPopular ? 'btn-primary' : isEnterprise ? 'btn-dark' : 'btn-secondary'}`}
                    >
                      {isEnterprise ? 'Contact sales' : 'Start free trial'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-10 card p-7">
            <h2 className="text-lg font-bold text-navy-800">Add-ons & usage-based pricing</h2>
            <div className="mt-4 grid md:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { name: 'Campaign credits', price: '₹2 per message', desc: 'WhatsApp & SMS campaigns. Pay only for what you send.' },
                { name: 'WhatsApp Business', price: 'Official API costs', desc: "Transparent pass-through of Meta's official rates." },
                { name: 'Premium AI', price: '₹999/month', desc: 'Advanced churn prediction and campaign copy generation.' },
                { name: 'Additional locations', price: '₹499/branch', desc: 'Add branches beyond your plan limit.' },
              ].map((addon) => (
                <div key={addon.name} className="rounded-xl border border-navy-100 p-4">
                  <h3 className="text-sm font-bold text-navy-800">{addon.name}</h3>
                  <p className="mt-0.5 text-base font-extrabold text-mint-600">{addon.price}</p>
                  <p className="mt-1 text-xs text-navy-400">{addon.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
