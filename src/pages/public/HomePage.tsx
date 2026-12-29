import { useState } from 'react';
import {
  ArrowRight, Wallet, Store, Gift, MapPin, Sparkles, Bell, Video,
  Coffee, ShoppingBag, Scissors, Dumbbell,
  Fuel, Stethoscope, ChevronDown, Check,
} from 'lucide-react';
import { useHashRoute } from '@/lib/router';
import { StampStage } from '@/components/public/StampStage';

const FAQS = [
  {
    q: 'Do my customers need to download an app?',
    a: 'No. They scan your counter QR with their phone camera, verify their mobile number once, and their loyalty card opens in the browser. They can add it to the home screen so it behaves like an app — with your brand on the icon.',
  },
  {
    q: 'How long does it take to get started?',
    a: 'About 10 minutes. Add your business name, pick a reward (for example, 10 visits = 1 free coffee), and your counter QR is ready to print or display.',
  },
  {
    q: 'What kinds of rewards can I run?',
    a: 'Points, stamp cards, tiered VIP memberships, prepaid packages, referrals, gift cards and milestone rewards — all configurable per branch. Mix them: stamps for daily visits, points for bigger spends.',
  },
  {
    q: 'How do I know it is working?',
    a: 'Your dashboard shows every scan, repeat-visit rate, and customers who have not returned in a while. The AI assistant suggests who to win back next.',
  },
  {
    q: 'Can customers lose their card or share it?',
    a: 'The counter QR only joins the programme. Points are stamped by you after you type the bill — a photo of the join QR cannot mint points. The customer card QR is live for 90 seconds and works once, so a screenshot sent later is rejected. A lost phone is recovered with the same number. Rewards redeem through one-time codes you confirm at the till.',
  },
  {
    q: 'Does DUKAAN+ work with WhatsApp?',
    a: 'Yes. Campaigns can go out over the WhatsApp Business API alongside email, web push and in-app notifications.',
  },
];

const INDUSTRIES = ['Cafés', 'Salons', 'Gyms', 'Restaurants', 'Car washes', 'Bakeries', 'Spas', 'Retail stores', 'Ice-cream parlours', 'Pizzerias', 'Nail studios', 'Juice bars'];

export function HomePage() {
  const { navigate } = useHashRoute();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 pt-10 lg:pt-16 pb-8 lg:pb-10">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-16 items-center">
            <div>
              <h1 className="display text-[2.6rem] sm:text-5xl lg:text-[4.15rem] leading-[1.04] text-balance">
                Turn first visits into <em className="italic">regulars.</em>
              </h1>
              <p className="mt-6 text-lg text-navy-500 max-w-md leading-relaxed">
                DUKAAN+ puts every shop’s card in one wallet. They scan the QR on your counter, collect stamps or points, and come back for the reward — no app, no paper cards.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button onClick={() => navigate('/signup')} className="btn-primary btn-lg">
                  Start your free trial
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => navigate('/how-it-works')} className="btn-secondary btn-lg">
                  See how it works
                </button>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy-500">
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> 3-day free trial</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> No payment details</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> Live in 10 minutes</li>
              </ul>
              <div className="mt-6 pt-5 border-t border-navy-100 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-sm text-navy-500">
                <span>Collecting stamps? <button onClick={() => navigate('/signup?as=customer')} className="font-semibold text-navy-800 hover:underline">Open your rewards →</button></span>
                <span className="hidden sm:inline text-navy-200">·</span>
                <span>Have a business account? <button onClick={() => navigate('/signin')} className="font-semibold text-navy-800 hover:underline">Sign in</button></span>
              </div>
            </div>
            <StampStage />
          </div>
        </div>
      </section>

      <section className="bg-navy-800 text-navy-50 py-4 overflow-hidden" aria-label="Businesses that use DUKAAN+">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center shrink-0" aria-hidden={copy === 1}>
              {INDUSTRIES.map((label) => (
                <span key={label} className="flex items-center font-display italic text-lg">
                  <span className="px-5">{label}</span>
                  <span className="text-mint-400 text-xs" aria-hidden>✺</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan">
          <div className="heading-gap max-w-2xl mx-auto text-center">
            <h2 className="display text-3xl lg:text-5xl text-balance">From first visit to regular</h2>
            <p className="mt-4 text-lg text-navy-500">Go live today. Your customers need nothing but their phone camera.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                n: '1',
                img: '/photo-counter-qr.webp',
                title: 'Put your QR on the counter',
                desc: 'Sign up, set your reward — say, 10 visits = 1 free coffee — and display your counter QR. Print it or show it on a tablet.',
              },
              {
                n: '2',
                img: '/hero-cafe-scan.webp',
                title: 'Customers scan and join',
                desc: 'They scan with the built-in camera, verify their number once, and your branded card appears in a wallet they already keep for every shop.',
              },
              {
                n: '3',
                img: '/photo-salon-owner.webp',
                title: 'They come back for the reward',
                desc: 'Every visit earns stamps or points. When the card fills, they show it. You confirm with one tap.',
              },
            ].map((step) => (
              <article key={step.title} className="group">
                <div className="relative overflow-hidden rounded-[1.75rem] aspect-[4/3] bg-navy-100">
                  <img src={step.img} alt="" className="h-full w-full object-cover transition-transform duration-700 ease-exp-out group-hover:scale-[1.04]" />
                  <span className="absolute top-4 left-4 h-8 w-8 rounded-full bg-white/90 text-navy-800 text-sm font-semibold flex items-center justify-center">{step.n}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-navy-800">{step.title}</h3>
                <p className="mt-2 text-sm text-navy-500 leading-relaxed">{step.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad pt-0">
        <div className="container-dukaan">
          <div className="heading-gap max-w-2xl">
            <h2 className="display text-3xl lg:text-5xl text-balance">One QR. The whole programme.</h2>
            <p className="mt-4 text-lg text-navy-500">Stamp cards are the start. DUKAAN+ also runs points, memberships, WhatsApp campaigns and nearby offers — from the same scan.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { icon: Gift, title: 'Stamp cards', desc: 'Scan, collect, return.' },
              { icon: Wallet, title: 'One wallet', desc: 'Every shop, one phone number.' },
              { icon: Sparkles, title: 'Scratch & surprises', desc: 'Instant rewards after a visit.' },
              { icon: MapPin, title: 'Nearby offers', desc: 'Consent-based geofences.' },
              { icon: Bell, title: 'WhatsApp campaigns', desc: 'Birthdays and win-backs.' },
              { icon: Store, title: 'Multi-branch', desc: 'One QR, every location.' },
              { icon: Video, title: 'Talk. Get the reel.', desc: 'Pauses cut, captions burned, ready for Reels.' },
            ].map((feat) => (
              <button
                key={feat.title}
                onClick={() => navigate(feat.title.includes('reel') ? '/signup?as=merchant' : '/businesses')}
                className="text-left rounded-[1.5rem] bg-white border border-navy-100 p-6 hover:border-navy-800 transition-colors duration-200 group"
              >
                <feat.icon className="h-5 w-5 text-navy-800" strokeWidth={1.6} />
                <p className="mt-8 text-lg font-semibold text-navy-800">{feat.title}</p>
                <p className="mt-1 text-sm text-navy-500">{feat.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-navy-400 group-hover:text-navy-800">
                  Learn more <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad bg-white/40">
        <div className="container-dukaan">
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-12 items-center">
            <div>
              <h2 className="display text-3xl lg:text-5xl text-balance">Scan the QR. Join the club. Keep the card.</h2>
              <p className="mt-4 text-lg text-navy-500 leading-relaxed">
                This is not a video. The demo QR is a live DUKAAN+ join code; the wallet is what your customer sees on their own phone.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-navy-700">
                {[
                  'Works with iPhone and Android cameras',
                  'One number unlocks every shop they join',
                  'Home-screen install — the card becomes an icon',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-mint-500 mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <button onClick={() => navigate('/qr-demo')} className="btn-primary btn-lg mt-8">
                Open the live demo <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <div className="overflow-hidden rounded-[2rem] aspect-[16/11]">
                <img src="/photo-counter-qr.webp" alt="Counter QR stand" className="h-full w-full object-cover" />
              </div>
              <div className="absolute -bottom-6 -left-2 sm:left-8 w-48 rounded-2xl bg-white p-4 shadow-navy-lg">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-400">Just now</p>
                <p className="mt-1 font-semibold text-navy-800">+1 stamp · Brew &amp; Co</p>
                <p className="text-sm text-navy-500">8 of 10 to a free coffee</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan">
          <div className="heading-gap max-w-2xl">
            <h2 className="display text-3xl lg:text-5xl text-balance">Built for the shop you actually run</h2>
            <p className="mt-4 text-lg text-navy-500">Templates for cafés, salons, gyms, clinics and the rest of the street.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { icon: Coffee, label: 'Cafés' },
              { icon: ShoppingBag, label: 'Retail' },
              { icon: Scissors, label: 'Salons' },
              { icon: Dumbbell, label: 'Gyms' },
              { icon: Fuel, label: 'Fuel' },
              { icon: Stethoscope, label: 'Clinics' },
            ].map((ind) => (
              <button key={ind.label} onClick={() => navigate('/industries')} className="rounded-[1.4rem] bg-white border border-navy-100 p-5 text-center hover:border-navy-800 transition-colors">
                <ind.icon className="w-5 h-5 text-navy-800 mx-auto" strokeWidth={1.6} />
                <p className="mt-3 text-sm font-medium text-navy-700">{ind.label}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad pt-0">
        <div className="container-narrow">
          <div className="heading-gap text-center">
            <h2 className="display text-3xl lg:text-5xl text-balance">Questions, answered</h2>
          </div>
          <div className="divide-y divide-navy-100 border-y border-navy-100">
            {FAQS.map((faq, i) => (
              <div key={faq.q}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between gap-4 py-5 text-left"
                  aria-expanded={openFaq === i}
                >
                  <span className="text-base font-semibold text-navy-800">{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-navy-400 flex-shrink-0 transition-transform duration-200 ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <p className="pb-5 text-sm text-navy-500 leading-relaxed max-w-2xl animate-fade-in">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 pb-16 lg:pb-24">
        <div className="container-dukaan">
          <div className="rounded-[2rem] bg-navy-800 px-8 py-14 lg:px-16 lg:py-20 text-center">
            <h2 className="display text-3xl lg:text-5xl text-navy-50 text-balance">Ready to bring them back?</h2>
            <p className="mt-4 text-lg text-navy-300 max-w-xl mx-auto">Set up your programme in minutes. 3-day free trial, no credit card.</p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={() => navigate('/signup')} className="btn-primary btn-lg !bg-navy-50 !text-navy-800 hover:!bg-white">
                Start free trial <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/contact')} className="btn-secondary btn-lg !border-navy-500 !text-navy-50 hover:!bg-white/10 hover:!border-navy-50">
                Talk to us
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
