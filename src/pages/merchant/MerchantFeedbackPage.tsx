import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/merchant/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Star, MessageSquareHeart, ThumbsUp, Trash2, Inbox } from 'lucide-react';
import type { Merchant } from '@/lib/types';

interface FeedbackRow {
  id: string;
  rating: number;
  comment: string | null;
  went_to_google: boolean;
  would_recommend: boolean | null;
  created_at: string;
  customer_merchants: { tier: string } | null;
  profiles: { full_name: string | null } | null;
}

export function MerchantFeedbackPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState('');
  const [rows, setRows] = useState<FeedbackRow[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: staffData } = await supabase
        .from('staff')
        .select('merchant_id, merchants(name)')
        .eq('user_id', profile.id)
        .maybeSingle();
      if (!staffData) { setLoading(false); return; }
      const mid = (staffData as any).merchant_id as string;
      setMerchantId(mid);
      setMerchantName(((staffData as any).merchants as Merchant)?.name || '');

      const { data } = await supabase
        .from('visit_feedback')
        .select('*, customer_merchants(tier), profiles(full_name)')
        .eq('merchant_id', mid)
        .order('created_at', { ascending: false })
        .limit(100);
      setRows((data as unknown as FeedbackRow[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const avg = rows.length > 0
    ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1)
    : null;
  const privateCount = rows.filter((r) => r.rating <= 3).length;
  const googleCount = rows.filter((r) => r.went_to_google).length;

  const remove = async (id: string) => {
    const { error } = await supabase.rpc('merchant_delete_feedback', { p_feedback_id: id });
    if (!error) setRows(rows.filter((r) => r.id !== id));
  };

  return (
    <DashboardLayout activePage="feedback">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Feedback</h1>
          <p className="text-sm text-navy-400 mt-1">What customers say after their visit — bad news lands here, not on Google.</p>
        </div>

        {loading ? (
          <Spinner className="py-20" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Inbox className="w-8 h-8" />}
            title="No feedback yet"
            description="When customers rate their visit from their card, ratings and private notes appear here."
          />
        ) : (
          <>
            {/* Summary tiles */}
            <div className="grid grid-cols-3 gap-3">
              <div className="card p-4">
                <p className="text-xs text-navy-400">Average rating</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-800 flex items-center gap-1.5">
                  {avg} <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                </p>
                <p className="text-[11px] text-navy-400">{rows.length} ratings</p>
              </div>
              <div className="card p-4">
                <p className="text-xs text-navy-400">Caught privately</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-800">{privateCount}</p>
                <p className="text-[11px] text-navy-400">1-3 star notes only you saw</p>
              </div>
              <div className="card p-4">
                <p className="text-xs text-navy-400">Sent to Google</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-800 flex items-center gap-1.5">
                  {googleCount} <ThumbsUp className="w-4 h-4 text-mint-500" />
                </p>
                <p className="text-[11px] text-navy-400">happy customers reviewing</p>
              </div>
            </div>

            {/* List */}
            <div className="space-y-2.5">
              {rows.map((r) => (
                <div key={r.id} className={`card p-4 ${r.rating <= 3 ? 'border-l-4 border-l-amber-400' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`w-4 h-4 ${n <= r.rating ? 'text-amber-400 fill-amber-400' : 'text-navy-200'}`} />
                        ))}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-navy-800">
                        {r.profiles?.full_name || 'Customer'}
                        <span className="ml-2 text-xs font-normal text-navy-400 capitalize">{r.customer_merchants?.tier || 'standard'} tier</span>
                      </p>
                      <p className="text-xs text-navy-400">
                        {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                    <button
                      onClick={() => remove(r.id)}
                      title="Delete this feedback"
                      className="p-1.5 rounded-lg hover:bg-red-50 flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                  {r.comment && (
                    <div className="mt-2.5 rounded-xl bg-navy-50 px-3.5 py-3">
                      <p className="text-xs font-semibold text-navy-500 flex items-center gap-1.5 mb-1">
                        <MessageSquareHeart className="w-3.5 h-3.5 text-navy-400" /> Private note
                      </p>
                      <p className="text-sm text-navy-700">{r.comment}</p>
                    </div>
                  )}
                  <div className="mt-2 flex gap-2">
                    {r.rating >= 4 && (
                      <span className="badge-mint badge">{r.went_to_google ? 'Shared on Google' : 'Happy customer'}</span>
                    )}
                    {r.rating <= 3 && <span className="badge-red badge">Needs attention</span>}
                    {r.would_recommend === true && <span className="badge-navy badge">Would recommend</span>}
                  </div>
                </div>
              ))}
            </div>
            {merchantName && rows.some((r) => r.rating <= 3) && (
              <p className="text-xs text-navy-400 text-center">
                Tip: reply to private feedback personally — customers who feel heard often upgrade their public review.
              </p>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
