import { useState, useEffect, useCallback } from 'react';
import { WalletLayout } from '@/components/wallet/WalletLayout';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useHashRoute } from '@/lib/router';
import { ArrowLeft, Gift, Star, Clock, TrendingUp, QrCode, Stamp, MessageSquareHeart, PartyPopper, ExternalLink, Apple } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { QRCode } from '@/components/ui/QRCode';
import { customerScanPayload, isMissingRpc, liveScanPayload } from '@/lib/join';
import type { CustomerMerchant, Merchant, Wallet as WalletType, Reward, LedgerEntry, StampCard, Redemption } from '@/lib/types';

function LiveCardQr({ merchantId, userId }: { merchantId: string; userId: string }) {
  const [payload, setPayload] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [live, setLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mint = useCallback(async () => {
    const { data, error: rpcError } = await supabase.rpc('issue_scan_challenge', { p_merchant_id: merchantId });
    if (rpcError || !data) {
      setLive(false);
      setPayload(customerScanPayload(userId, merchantId));
      setSeconds(0);
      setError(isMissingRpc(rpcError?.message)
        ? 'Show this at the till. The shop types your bill — this code only says who you are.'
        : (rpcError?.message || 'Could not mint a live QR'));
      return;
    }
    const row = data as { nonce?: string; payload?: string; expires_at?: string };
    setLive(true);
    setPayload(row.payload || (row.nonce ? liveScanPayload(row.nonce) : null));
    const exp = row.expires_at ? Math.max(0, Math.floor((new Date(row.expires_at).getTime() - Date.now()) / 1000)) : 90;
    setSeconds(exp);
    setError(null);
  }, [merchantId, userId]);

  useEffect(() => {
    mint();
  }, [mint]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = window.setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          mint();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [seconds > 0, mint]);

  return (
    <div className="text-center">
      <p className="text-sm text-navy-400 mb-4">
        {live
          ? `Show this live code at the till. A photo of it will stop working in ${seconds || 90} seconds, and it can only be stamped once.`
          : 'Show this at the till. Points come from the bill the shop types, not from this picture.'}
      </p>
      {payload ? <QRCode value={payload} size={220} className="mx-auto" /> : <Spinner className="py-10" />}
      {error && !live && <p className="mt-3 text-xs text-navy-500">{error}</p>}
      {error && live && <p className="mt-3 text-xs text-red-600">{error}</p>}
      {payload && live && <p className="mt-4 text-sm font-semibold tabular-nums text-navy-700">{seconds}s remaining</p>}
      <p className="mt-1 text-xs text-navy-400">Points come from the bill the shop enters — this QR only says who you are.</p>
    </div>
  );
}

interface FeedbackModalProps {
  merchantName: string;
  hasGoogleLink: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string, wentToGoogle: boolean) => void;
}

function FeedbackModal({ merchantName, hasGoogleLink, submitting, onClose, onSubmit }: FeedbackModalProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const happy = rating >= 4;

  return (
    <div className="space-y-4">
      <p className="text-sm text-navy-400">How was your visit to {merchantName}?</p>
      <div className="flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onClick={() => setRating(n)}
            className="p-1 transition-transform hover:scale-110"
          >
            <Star
              className={`w-9 h-9 transition-colors ${(hover || rating) >= n ? 'text-amber-400 fill-amber-400' : 'text-navy-200'}`}
            />
          </button>
        ))}
      </div>
      {rating > 0 && (
        <>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder={happy ? 'Anything you loved? (optional)' : 'What went wrong? Your message goes privately to the owner — not to Google.'}
            className="w-full rounded-xl border border-navy-100 px-4 py-3 text-sm text-navy-700 placeholder:text-navy-300 focus:outline-none focus:border-mint-400"
          />
          {happy && hasGoogleLink ? (
            <Button className="w-full" loading={submitting} onClick={() => onSubmit(rating, comment, true)}>
              <ExternalLink className="w-4 h-4" /> Submit &amp; share on Google
            </Button>
          ) : (
            <Button className="w-full" loading={submitting} onClick={() => onSubmit(rating, comment, false)}>
              Send feedback
            </Button>
          )}
          <p className="text-xs text-navy-400 text-center">
            {happy && hasGoogleLink
              ? 'You can edit your review before posting it on Google.'
              : 'Only the business owner reads this — never posted publicly.'}
          </p>
          <button type="button" onClick={onClose} className="w-full text-center text-xs text-navy-300 hover:text-navy-500">
            Not now
          </button>
        </>
      )}
    </div>
  );
}

interface CardDetailPageProps {
  cardId: string;
}

export function CardDetailPage({ cardId }: CardDetailPageProps) {
  const { user } = useAuth();
  const { navigate } = useHashRoute();
  const [loading, setLoading] = useState(true);
  const [card, setCard] = useState<(CustomerMerchant & { merchants: Merchant; wallets: WalletType | null }) | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [stampCards, setStampCards] = useState<StampCard[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemCode, setRedeemCode] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState<{ stamps: number; wentToGoogle: boolean } | null>(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: cardData } = await supabase
        .from('customer_merchants')
        .select('*, merchants(*), wallets(*)')
        .eq('id', cardId)
        .maybeSingle();
      setCard(cardData as (CustomerMerchant & { merchants: Merchant; wallets: WalletType | null }) | null);

      if (cardData) {
        const { data: rewardsData } = await supabase
          .from('rewards')
          .select('*')
          .eq('merchant_id', cardData.merchant_id)
          .eq('is_active', true)
          .order('points_cost', { ascending: true });
        setRewards((rewardsData as Reward[]) || []);

        if (cardData.wallets) {
          const { data: ledgerData } = await supabase
            .from('ledger')
            .select('*')
            .eq('customer_merchant_id', cardId)
            .order('created_at', { ascending: false })
            .limit(10);
          setLedger((ledgerData as LedgerEntry[]) || []);
        }

        const { data: stampsData } = await supabase
          .from('stamp_cards')
          .select('*')
          .eq('customer_merchant_id', cardId)
          .eq('completed', false);
        setStampCards((stampsData as StampCard[]) || []);

        const { data: redemptionsData } = await supabase
          .from('redemptions')
          .select('*')
          .eq('customer_merchant_id', cardId)
          .order('created_at', { ascending: false })
          .limit(5);
        setRedemptions((redemptionsData as Redemption[]) || []);
      }
      setLoading(false);
    })();
  }, [cardId]);

  const handleRedeem = async (rewardId: string) => {
    if (!card || !user) return;
    setRedeemError(null);
    const { data, error } = await supabase.rpc('process_redeem', {
      p_merchant_id: card.merchant_id,
      p_user_id: user.id,
      p_reward_id: rewardId,
    });
    if (error) {
      setRedeemError(error.message);
    } else if (data) {
      const result = data as { code: string; new_balance: number };
      setRedeemCode(result.code);
      // Refresh data
      window.location.reload();
    }
  };

  const reviewUrl = (card?.merchants.review_url || '').trim();
  const feedbackEnabled = reviewUrl !== '' && !(card?.merchants.review_link_disabled ?? false);
  const stampReward = card?.merchants.feedback_reward_stamps ?? 1;

  const submitFeedback = async (rating: number, comment: string, wentToGoogle: boolean) => {
    if (!card || !user) return;
    setSubmittingFeedback(true);
    const { data, error } = await supabase.rpc('submit_visit_feedback', {
      p_merchant_id: card.merchant_id,
      p_rating: rating,
      p_comment: comment.trim() ? comment.trim() : null,
      p_would_recommend: rating >= 4,
      p_went_to_google: wentToGoogle,
    });
    if (error) {
      setSubmittingFeedback(false);
      setShowFeedback(false);
      return;
    }
    const result = (data || {}) as { status?: string; stamps_awarded?: number };
    if (result.status === 'ok') {
      setFeedbackDone({ stamps: result.stamps_awarded || 0, wentToGoogle });
      if (wentToGoogle && reviewUrl) {
        window.open(reviewUrl, '_blank', 'noopener');
      }
      const { data: stampsData } = await supabase
        .from('stamp_cards')
        .select('*')
        .eq('customer_merchant_id', cardId)
        .eq('completed', false);
      setStampCards((stampsData as StampCard[]) || []);
    }
    setSubmittingFeedback(false);
    setShowFeedback(false);
  };

  if (loading) return <WalletLayout activeTab="cards"><Spinner className="py-20" /></WalletLayout>;
  if (!card) return <WalletLayout activeTab="cards"><EmptyState title="Card not found" /></WalletLayout>;

  return (
    <WalletLayout activeTab="cards">
      <div className="p-4 space-y-5">
        <button onClick={() => navigate('/app/wallet/cards')} className="flex items-center gap-1.5 text-sm text-navy-400 hover:text-navy-600">
          <ArrowLeft className="w-4 h-4" /> Back to cards
        </button>

        {/* Card */}
        <div
          className="rounded-2xl p-6 text-white shadow-navy-lg"
          style={{ background: `linear-gradient(135deg, ${card.merchants.brand_color}, ${card.merchants.brand_color}cc)` }}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm opacity-80">{card.merchants.name}</p>
              <p className="text-4xl font-extrabold mt-1 tabular-nums">{(card.wallets?.balance || 0).toLocaleString('en-IN')}</p>
              <p className="text-xs opacity-70">points available</p>
            </div>
            {card.tier !== 'standard' && (
              <span className="badge bg-white/20 text-white">
                <Star className="w-3 h-3" /> {card.tier}
              </span>
            )}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
            <div>
              <p className="opacity-70">Visits</p>
              <p className="font-bold text-base">{card.total_visits}</p>
            </div>
            <div>
              <p className="opacity-70">Spent</p>
              <p className="font-bold text-base">₹{card.total_spent.toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="opacity-70">Lifetime</p>
              <p className="font-bold text-base">{card.wallets?.lifetime_earned || 0}</p>
            </div>
          </div>
          <button
            onClick={() => setShowQR(true)}
            className="mt-5 w-full bg-white/15 hover:bg-white/25 rounded-xl py-2.5 text-sm font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <QrCode className="w-4 h-4" /> Show my QR code
          </button>
        </div>

        {/* Wallet pass buttons */}
        <div className="card p-4">
          <p className="text-sm font-semibold text-navy-800 flex items-center gap-2">
            <Apple className="w-4 h-4" /> Apple Wallet & Google Wallet
          </p>
          <p className="mt-1 text-xs text-navy-400">
            Add this card to your home screen with Show my QR. Native wallet passes go live after the shop uploads its certificates.
          </p>
        </div>

        <button
          onClick={() => { setFeedbackDone(null); setShowFeedback(true); }}
          className="card p-4 w-full flex items-center gap-3 text-left hover:shadow-navy-lg transition-shadow"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
            <MessageSquareHeart className="w-5 h-5 text-amber-500" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-navy-800">Rate your visit</p>
            <p className="text-xs text-navy-400">
              {feedbackEnabled
                ? stampReward > 0
                  ? `Takes 5 seconds · earn ${stampReward} stamp${stampReward > 1 ? 's' : ''} for your card`
                  : 'Takes 5 seconds'
                : 'Share feedback privately with ' + card.merchants.name}
            </p>
          </div>
          <Star className="w-5 h-5 text-navy-200" />
        </button>

        {/* Stamp cards */}
        {stampCards.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-navy-800 mb-3">Stamp cards</h2>
            {stampCards.map((sc) => (
              <div key={sc.id} className="card p-5 mb-3">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-navy-700">{sc.goal - sc.stamps_earned} stamps to go</p>
                  <span className="text-xs text-navy-400">{sc.stamps_earned} / {sc.goal}</span>
                </div>
                <div className="flex gap-1.5">
                  {Array.from({ length: sc.goal }).map((_, i) => (
                    <div
                      key={i}
                      className={`flex-1 h-8 rounded-lg flex items-center justify-center ${i < sc.stamps_earned ? 'bg-mint-400' : 'bg-navy-100'}`}
                    >
                      {i < sc.stamps_earned && <Stamp className="w-4 h-4 text-navy-800" />}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Available rewards */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Available rewards</h2>
          {rewards.length === 0 ? (
            <div className="card p-6 text-center text-sm text-navy-400">No rewards available yet.</div>
          ) : (
            <div className="space-y-2.5">
              {rewards.map((reward) => {
                const canAfford = (card.wallets?.balance || 0) >= reward.points_cost;
                return (
                  <div key={reward.id} className="card p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center">
                        <Gift className="w-5 h-5 text-mint-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-navy-800">{reward.name}</p>
                        <p className="text-xs text-navy-400">{reward.points_cost} points</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={canAfford ? 'primary' : 'secondary'}
                      disabled={!canAfford}
                      onClick={() => handleRedeem(reward.id)}
                    >
                      {canAfford ? 'Redeem' : 'Not enough'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
          {redeemError && <p className="mt-3 text-sm text-red-600 text-center">{redeemError}</p>}
        </div>

        {/* Recent activity */}
        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Recent activity</h2>
          {ledger.length === 0 ? (
            <div className="card p-6 text-center text-sm text-navy-400">No activity yet.</div>
          ) : (
            <div className="card divide-y divide-navy-50">
              {ledger.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${entry.points > 0 ? 'bg-mint-100' : 'bg-red-50'}`}>
                      <TrendingUp className={`w-4 h-4 ${entry.points > 0 ? 'text-mint-600' : 'text-red-500'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-navy-700 capitalize">{entry.entry_type}</p>
                      <p className="text-xs text-navy-400">{entry.reason || '—'}</p>
                    </div>
                  </div>
                  <p className={`text-sm font-bold ${entry.points > 0 ? 'text-mint-600' : 'text-red-500'}`}>
                    {entry.points > 0 ? '+' : ''}{entry.points}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active redemptions */}
        {redemptions.filter(r => r.status === 'pending').length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-navy-800 mb-3">Active redemption codes</h2>
            {redemptions.filter(r => r.status === 'pending').map((r) => (
              <div key={r.id} className="card p-4 border-2 border-mint-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-navy-400">Show this code at the counter</p>
                    <p className="text-2xl font-extrabold text-navy-800 tracking-widest font-mono">{r.code}</p>
                  </div>
                  <Clock className="w-5 h-5 text-gold-500" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feedback modal */}
      <Modal open={showFeedback} onClose={() => setShowFeedback(false)} title="Rate your visit">
        <FeedbackModal
          merchantName={card.merchants.name}
          hasGoogleLink={reviewUrl !== ''}
          submitting={submittingFeedback}
          onClose={() => setShowFeedback(false)}
          onSubmit={submitFeedback}
        />
      </Modal>

      {/* Feedback thank-you modal */}
      <Modal open={!!feedbackDone} onClose={() => setFeedbackDone(null)} title="Thank you!">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-4">
            <PartyPopper className="w-7 h-7 text-mint-600" />
          </div>
          {feedbackDone?.wentToGoogle ? (
            <p className="text-sm text-navy-500">Thanks for the rating! We opened Google in a new tab so you can post your review.</p>
          ) : (
            <p className="text-sm text-navy-500">Your message went straight to the owner. Thanks for helping {card.merchants.name} get better.</p>
          )}
          {feedbackDone && feedbackDone.stamps > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-3 py-1.5 text-sm font-semibold text-mint-600">
              <Stamp className="w-4 h-4" /> +{feedbackDone.stamps} stamp{feedbackDone.stamps > 1 ? 's' : ''} added to your card
            </p>
          )}
        </div>
      </Modal>

      {/* QR modal */}
      <Modal open={showQR} onClose={() => setShowQR(false)} title="Live card QR">
        {user && <LiveCardQr merchantId={card.merchant_id} userId={user.id} />}
      </Modal>

      {/* Redemption code modal */}
      <Modal open={!!redeemCode} onClose={() => setRedeemCode(null)} title="Reward redeemed!">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-4">
            <Gift className="w-7 h-7 text-mint-600" />
          </div>
          <p className="text-sm text-navy-400 mb-3">Show this code at the counter to claim your reward</p>
          <p className="text-3xl font-extrabold text-navy-800 tracking-widest font-mono">{redeemCode}</p>
          <p className="mt-3 text-xs text-navy-400">Code expires in 24 hours</p>
        </div>
      </Modal>
    </WalletLayout>
  );
}
