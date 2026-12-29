import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { CreditCard, Check, Receipt, Zap } from 'lucide-react';
import type { Plan, Subscription, Invoice, Merchant } from '@/lib/types';

export function MerchantBillingPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchants(*), merchants.subscriptions(*)')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (staffData) {
        const m = (staffData as any).merchants as Merchant;
        setMerchant(m);
        const subs = (staffData as any).merchants.subscriptions as Subscription[];
        if (subs && subs.length > 0) setSubscription(subs[0]);
      }

      const { data: planData } = await supabase.from('plans').select('*').order('sort_order');
      setPlans((planData as Plan[]) || []);

      if (merchant) {
        const { data: invData } = await supabase.from('invoices').select('*').eq('merchant_id', merchant.id).order('created_at', { ascending: false });
        setInvoices((invData as Invoice[]) || []);
      }
      setLoading(false);
    })();
  }, [profile, merchant]);

  const changePlan = async (planId: string) => {
    if (!subscription || !merchant) return;
    await supabase.from('subscriptions').update({ plan_id: planId }).eq('id', subscription.id);
    await supabase.from('merchants').update({ plan_id: planId }).eq('id', merchant.id);
    setSubscription({ ...subscription, plan_id: planId });
    setMerchant({ ...merchant, plan_id: planId });
  };

  if (loading) return <DashboardLayout activePage="billing"><Spinner className="py-20" /></DashboardLayout>;

  return (
    <DashboardLayout activePage="billing">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Billing & subscription</h1>
          <p className="text-sm text-navy-400 mt-1">Manage your plan, invoices and payment method</p>
        </div>

        {/* Current plan */}
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-mint-600" />
                <h2 className="text-lg font-bold text-navy-800">Current plan</h2>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy-800 capitalize">{subscription?.plan_id || 'starter'}</p>
              <p className="text-sm text-navy-400">{subscription?.billing_cycle} billing · {subscription?.status}</p>
              {subscription?.current_period_end && (
                <p className="text-xs text-navy-400 mt-1">Renews on {new Date(subscription.current_period_end).toLocaleDateString('en-IN')}</p>
              )}
            </div>
            {subscription?.status === 'trial' && (
              <span className="badge-gold badge"><Zap className="w-3 h-3" /> Trial</span>
            )}
          </div>
        </div>

        {/* Plans */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Available plans</h2>
          <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-3">
            {plans.map((plan) => {
              const isCurrent = subscription?.plan_id === plan.id;
              return (
                <div key={plan.id} className={`card p-5 ${isCurrent ? 'ring-2 ring-mint-400' : ''}`}>
                  <h3 className="font-bold text-navy-800">{plan.name}</h3>
                  <p className="mt-1 text-2xl font-extrabold text-navy-800">₹{plan.price_monthly.toLocaleString('en-IN')}<span className="text-xs text-navy-400 font-normal">/mo</span></p>
                  <p className="text-xs text-navy-400 mt-1">{plan.max_branches === 999 ? 'Unlimited' : plan.max_branches} branches</p>
                  <Button
                    size="sm"
                    variant={isCurrent ? 'secondary' : 'primary'}
                    className="w-full mt-3"
                    disabled={isCurrent}
                    onClick={() => changePlan(plan.id)}
                  >
                    {isCurrent ? 'Current plan' : 'Switch'}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment method */}
        <div className="card p-6">
          <h2 className="text-lg font-bold text-navy-800 mb-3">Payment method</h2>
          <div className="rounded-xl bg-navy-50 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-navy-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-navy-700">Razorpay</p>
              <p className="text-xs text-navy-400">No payment method configured. Add one to upgrade from trial.</p>
            </div>
            <Button size="sm" variant="secondary">Add card</Button>
          </div>
          <p className="mt-3 text-xs text-navy-400">Payments are processed securely via Razorpay with server-side verification. GST invoice will be provided.</p>
        </div>

        {/* Invoices */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Invoices</h2>
          {invoices.length === 0 ? (
            <div className="card p-8 text-center text-sm text-navy-400">
              <Receipt className="w-6 h-6 mx-auto mb-2 text-navy-300" />
              No invoices yet. Your first invoice will appear here after your trial ends.
            </div>
          ) : (
            <div className="card divide-y divide-navy-50">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-navy-800">{inv.invoice_number}</p>
                    <p className="text-xs text-navy-400">{new Date(inv.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-navy-800">₹{inv.total.toLocaleString('en-IN')}</span>
                    <span className={`badge ${inv.status === 'paid' ? 'badge-mint' : inv.status === 'failed' ? 'badge-red' : 'badge-gold'}`}>{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
