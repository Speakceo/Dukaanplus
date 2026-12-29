import { Search, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';

const faqs = [
  { q: "How do I join a merchant's loyalty programme?", a: "Scan the merchant's QR code at their counter, verify your phone number with OTP, and you're instantly enrolled. No app install needed." },
  { q: 'Do I need to install an app?', a: "No. DUKAAN+ works through your phone's browser. You can optionally add the DUKAAN+ wallet to your home screen as a PWA, or add individual loyalty cards to Apple Wallet or Google Wallet." },
  { q: 'How do I earn points?', a: "When you make a purchase, the merchant enters the amount or scans your QR code. Points are automatically calculated based on the merchant's programme rules (e.g., 1 point per rupee) and added to your wallet." },
  { q: 'How do I redeem rewards?', a: 'Open your DUKAAN+ wallet, tap the reward you want to redeem, and a one-time code is generated. Show this code to the merchant at the counter. They verify it and your reward is applied.' },
  { q: 'Is my data safe?', a: 'Yes. Your data is encrypted in transit and at rest. Each business can only see the data you share with them. You can export or delete your data anytime. We never sell your personal information.' },
  { q: 'Can I control which notifications I receive?', a: 'Absolutely. Go to Preferences in your wallet to choose which channels (WhatsApp, email, push) you want to receive, and revoke consent anytime.' },
  { q: 'How much does DUKAAN+ cost for customers?', a: 'DUKAAN+ is completely free for customers. Businesses pay for the platform.' },
  { q: 'What happens to my points if a business closes?', a: "If a business unfortunately closes, you'll be notified and given a grace period to redeem any remaining rewards before they expire." },
];

export function HelpPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const filtered = faqs.filter(f => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="display text-4xl lg:text-5xl">Help centre</h1>
          <p className="mt-4 text-lg text-navy-500">Find answers to common questions.</p>
          <div className="mt-6 max-w-xl mx-auto">
            <Input placeholder="Search for help..." value={query} onChange={(e) => setQuery(e.target.value)} icon={<Search className="w-4 h-4" />} />
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-2.5">
            {filtered.map((faq, i) => (
              <div key={i} className="card overflow-hidden">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="w-full flex items-center justify-between px-5 py-3.5 text-left"
                >
                  <span className="font-semibold text-navy-800 text-sm">{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-navy-400 transition-transform flex-shrink-0 ml-3 ${open === i ? 'rotate-180' : ''}`} />
                </button>
                {open === i && (
                  <div className="px-5 pb-3.5 text-navy-500 text-sm leading-relaxed animate-fade-in">{faq.a}</div>
                )}
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="card p-6 text-center text-navy-400">No results found. Try a different search.</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
