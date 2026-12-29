import type { ReactNode } from 'react';

interface PageHeroProps {
  title: string;
  lead?: string;
  children?: ReactNode;
  align?: 'left' | 'center';
}

export function PageHero({ title, lead, children, align = 'left' }: PageHeroProps) {
  return (
    <section className="page-hero">
      <div className={`container-dukaan px-4 sm:px-6 lg:px-8 ${align === 'center' ? 'text-center max-w-3xl mx-auto' : 'max-w-3xl'}`}>
        <h1 className="display text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] text-balance">{title}</h1>
        {lead && <p className="mt-4 text-lg text-navy-500 leading-relaxed">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
