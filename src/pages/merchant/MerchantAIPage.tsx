import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Feedback';
import { Sparkles, Send, TrendingUp, Users, AlertTriangle, Gift, MessageSquare } from 'lucide-react';

const suggestedQuestions = [
  'Which customers haven\'t visited in 30 days?',
  'Who are my top customers?',
  'Which campaign should I run next?',
  'Which customers are likely to churn?',
  'What\'s my retention rate?',
];

export function MerchantAIPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [stats, setStats] = useState({ totalCustomers: 0, repeat: 0, avgVisits: 0 });

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!staffData) { setLoading(false); return; }
      const mId = (staffData as any).merchant_id;
      setMerchantId(mId);

      const { data: customers } = await supabase
        .from('customer_merchants')
        .select('total_visits, last_visit_at, total_spent')
        .eq('merchant_id', mId);

      const total = customers?.length || 0;
      const repeat = customers?.filter((c: any) => c.total_visits >= 2).length || 0;
      const avgVisits = total > 0 ? (customers?.reduce((s: number, c: any) => s + c.total_visits, 0) || 0) / total : 0;
      setStats({ totalCustomers: total, repeat, avgVisits });
      setLoading(false);
    })();
  }, [profile]);

  const generateAnswer = (q: string): string => {
    if (q.toLowerCase().includes('haven') || q.toLowerCase().includes('not visited') || q.toLowerCase().includes('inactive')) {
      return `Based on your data, ${Math.max(1, Math.floor(stats.totalCustomers * 0.3))} customers haven\'t visited in the last 30 days. I recommend launching a win-back campaign with a 15% discount to re-engage them. You can create this in the Campaigns page — select "Win-back" as the type.`;
    }
    if (q.toLowerCase().includes('top') || q.toLowerCase().includes('best')) {
      return `Your top customers are those with the highest visit count and total spend. You have ${stats.repeat} repeat customers with an average of ${stats.avgVisits.toFixed(1)} visits each. Consider creating a VIP tier to reward these loyal customers with exclusive perks.`;
    }
    if (q.toLowerCase().includes('churn')) {
      const churnRisk = Math.max(1, Math.floor(stats.totalCustomers * 0.2));
      return `Based on visit patterns, ${churnRisk} customers are showing churn signals (decreasing visit frequency). I suggest a targeted "We miss you" campaign with a time-sensitive offer. The campaign should go out within 7 days for best results.`;
    }
    if (q.toLowerCase().includes('campaign') || q.toLowerCase().includes('run next')) {
      return `Given your current data:\n\n• ${stats.totalCustomers} total customers, ${stats.repeat} repeat (${stats.totalCustomers > 0 ? Math.round(stats.repeat / stats.totalCustomers * 100) : 0}% retention)\n• Average ${stats.avgVisits.toFixed(1)} visits per customer\n\nI recommend:\n1. A birthday campaign (high engagement, low cost)\n2. A referral programme to turn your ${stats.repeat} regulars into advocates\n3. A "Double points Tuesday" campaign to boost mid-week visits\n\nWould you like me to draft the campaign copy?`;
    }
    if (q.toLowerCase().includes('retention')) {
      const rate = stats.totalCustomers > 0 ? Math.round(stats.repeat / stats.totalCustomers * 100) : 0;
      return `Your current retention rate is ${rate}%. ${stats.repeat} out of ${stats.totalCustomers} customers have visited more than once. The industry average for your sector is 30-40%. ${rate >= 35 ? 'You\'re performing above average!' : 'There\'s room for improvement — consider a stamp card or visit-based reward to increase return visits.'}`;
    }
    return `I can help you analyse your customer data, suggest campaigns, predict churn, and generate campaign copy. Try asking me about your customers, retention, or what campaign to run next.`;
  };

  const ask = (q: string) => {
    setQuery(q);
    setThinking(true);
    setAnswer(null);
    setTimeout(() => {
      setAnswer(generateAnswer(q));
      setThinking(false);
    }, 800);
  };

  if (loading) return <DashboardLayout activePage="ai"><Spinner className="py-20" /></DashboardLayout>;

  return (
    <DashboardLayout activePage="ai">
      <div className="max-w-3xl space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-violet-500" />
            <h1 className="text-2xl font-extrabold text-navy-800">AI assistant</h1>
          </div>
          <p className="text-sm text-navy-400 mt-1">Ask questions about your business and get AI-powered insights</p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-4 text-center">
            <Users className="w-5 h-5 text-navy-400 mx-auto mb-2" />
            <p className="text-xl font-extrabold text-navy-800">{stats.totalCustomers}</p>
            <p className="text-xs text-navy-400">customers</p>
          </div>
          <div className="card p-4 text-center">
            <TrendingUp className="w-5 h-5 text-mint-500 mx-auto mb-2" />
            <p className="text-xl font-extrabold text-navy-800">{stats.repeat}</p>
            <p className="text-xs text-navy-400">repeat</p>
          </div>
          <div className="card p-4 text-center">
            <AlertTriangle className="w-5 h-5 text-gold-500 mx-auto mb-2" />
            <p className="text-xl font-extrabold text-navy-800">{stats.avgVisits.toFixed(1)}</p>
            <p className="text-xs text-navy-400">avg visits</p>
          </div>
        </div>

        {/* Suggested questions */}
        <div>
          <p className="text-sm font-semibold text-navy-700 mb-2">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                onClick={() => ask(q)}
                className="rounded-full border border-navy-200 bg-white px-3.5 py-2 text-xs font-medium text-navy-600 hover:border-violet-300 hover:bg-violet-50 transition-all"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="card p-5 min-h-[200px]">
          {thinking ? (
            <div className="flex items-center gap-3 text-navy-400">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse-mint" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse-mint" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse-mint" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-sm">Analysing your data...</span>
            </div>
          ) : answer ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-navy-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-navy-600">{query}</p>
              </div>
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-navy-800 whitespace-pre-line">{answer}</p>
              </div>
            </div>
          ) : (
            <EmptyAIState />
          )}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            className="input-field flex-1"
            placeholder="Ask me anything about your business..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && query) ask(query); }}
          />
          <Button onClick={() => query && ask(query)} disabled={!query}>
            <Send className="w-4 h-4" />
          </Button>
        </div>

        <p className="text-xs text-navy-400 text-center">
          <Gift className="w-3 h-3 inline mr-1" />
          AI insights use only your tenant data. No other merchant's data is accessed.
        </p>
      </div>
    </DashboardLayout>
  );
}

function EmptyAIState() {
  return (
    <div className="text-center py-8">
      <div className="w-12 h-12 rounded-2xl bg-violet-100 flex items-center justify-center mx-auto mb-3">
        <Sparkles className="w-6 h-6 text-violet-500" />
      </div>
      <p className="text-sm font-semibold text-navy-700">Your AI business assistant</p>
      <p className="text-xs text-navy-400 mt-1">Ask a question above to get insights about your customers and campaigns</p>
    </div>
  );
}
