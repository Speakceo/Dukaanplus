import { Coffee, Gift } from 'lucide-react';

const STAMPS = 6;
const FILLED = 5;

export function StampStage() {
  return (
    <div className="relative mx-auto w-full max-w-[420px] lg:max-w-none aspect-[4/5] lg:aspect-auto lg:h-[540px]">
      <p className="hidden lg:block absolute -top-2 right-6 font-display italic text-navy-600 text-lg leading-tight text-right">
        On your counter.<br />In their pocket.
      </p>
      <svg className="hidden lg:block absolute top-12 right-[42%] w-16 h-16 text-navy-300" viewBox="0 0 80 80" fill="none" aria-hidden>
        <path d="M8 8c28 6 48 22 58 58" stroke="currentColor" strokeWidth="1.4" />
        <path d="M54 58l14 10-4-16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className="absolute inset-x-8 top-10 bottom-0 lg:inset-x-auto lg:right-0 lg:top-16 lg:w-[72%] lg:h-[78%] overflow-hidden rounded-[3rem] lg:rounded-[12rem_12rem_2.5rem_2.5rem]">
        <img
          src="/hero-cafe-scan.webp"
          alt="A café counter with a customer ready to scan"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-900/25 to-transparent" />
      </div>

      <article className="absolute left-0 bottom-6 w-[78%] max-w-[280px] lg:left-0 lg:bottom-8 lg:w-[58%] rounded-[1.6rem] bg-white p-5 shadow-navy-lg animate-card-settle">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-xl text-navy-800 leading-none">Brew &amp; Co</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-navy-400">Coffee card</p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-800 text-navy-50">
            <Coffee className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {Array.from({ length: STAMPS }).map((_, i) => {
            const filled = i < FILLED;
            const isReward = i === STAMPS - 1;
            return (
              <div
                key={i}
                className={`aspect-square rounded-full border flex items-center justify-center ${
                  filled
                    ? 'border-navy-800 bg-navy-800 text-navy-50 animate-stamp-in'
                    : isReward
                      ? 'border-dashed border-navy-300 text-navy-400'
                      : 'border-navy-200 text-navy-200'
                }`}
                style={filled ? { animationDelay: `${0.45 + i * 0.12}s` } : undefined}
              >
                {isReward && !filled ? <Gift className="h-4 w-4" /> : <Coffee className="h-4 w-4" strokeWidth={1.75} />}
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm font-medium text-navy-700">1 more visit to a free cappuccino</p>
      </article>
    </div>
  );
}
