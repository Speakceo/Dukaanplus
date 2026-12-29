import { Coffee, ShoppingBag, Scissors, Dumbbell, Fuel, Stethoscope, UtensilsCrossed, Hotel, Car, PawPrint, Plane, GraduationCap, Bike, Sparkles, Store, Apple, Zap } from 'lucide-react';
import { useHashRoute } from '@/lib/router';

const industries = [
  { icon: UtensilsCrossed, label: 'Restaurants', desc: 'Visit-based rewards, birthday treats and table-return campaigns.' },
  { icon: Coffee, label: 'Cafes', desc: 'Digital stamp cards — buy 9 coffees, get the 10th free.' },
  { icon: Hotel, label: 'Hotels', desc: 'Tiered memberships with room upgrades and loyalty points.' },
  { icon: Store, label: 'QSR & fast food', desc: 'Points per rupee with streak bonuses for daily visits.' },
  { icon: Scissors, label: 'Salons & spas', desc: 'Prepaid packages, membership tiers and appointment reminders.' },
  { icon: Dumbbell, label: 'Gyms & fitness', desc: 'Membership subscriptions, class packs and milestone rewards.' },
  { icon: ShoppingBag, label: 'Supermarkets', desc: 'Points per rupee, cashback-style rewards and grocery coupons.' },
  { icon: ShoppingBag, label: 'Retail & fashion', desc: 'Tiered loyalty with early access to sales and birthday vouchers.' },
  { icon: Sparkles, label: 'Jewellery', desc: 'High-value tiered rewards and anniversary campaigns.' },
  { icon: Zap, label: 'Electronics', desc: 'Extended warranty rewards and purchase-based points.' },
  { icon: Fuel, label: 'Petrol pumps', desc: 'Points per litre, fuel cashback and vehicle-linked rewards.' },
  { icon: Car, label: 'Car washes', desc: 'Stamp cards — wash 5 cars, get the 6th free.' },
  { icon: Stethoscope, label: 'Clinics', desc: 'Appointment loyalty, health checkup reminders and family plans.' },
  { icon: Apple, label: 'Pharmacies', desc: 'Refill reminders, medicine subscription points and health tips.' },
  { icon: GraduationCap, label: 'Education', desc: 'Course completion rewards, referral bonuses and streak tracking.' },
  { icon: Plane, label: 'Travel', desc: 'Booking loyalty, tier upgrades and destination-based offers.' },
  { icon: Bike, label: 'Automotive', desc: 'Service milestones, referral rewards and seasonal campaigns.' },
  { icon: PawPrint, label: 'Pet shops', desc: 'Purchase points, grooming packages and pet birthday rewards.' },
  { icon: Store, label: 'E-commerce', desc: 'Online purchase points, cart abandonment win-backs and coupons.' },
  { icon: Store, label: 'Real estate', desc: 'Referral rewards, property visit stamps and broker loyalty.' },
  { icon: Sparkles, label: 'Professional services', desc: 'Consultation loyalty, retainer rewards and referral programmes.' },
];

export function IndustriesPage() {
  const { navigate } = useHashRoute();
  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="display text-4xl lg:text-5xl text-balance">Built for every industry</h1>
          <p className="mt-4 text-lg text-navy-500 max-w-2xl mx-auto">25+ industry templates. Each merchant customises branding, rules, catalogues and offers — no separate app needed.</p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {industries.map((ind) => (
              <div key={ind.label} className="card card-hover p-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-navy-50 flex items-center justify-center flex-shrink-0">
                    <ind.icon className="w-5 h-5 text-navy-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-navy-800">{ind.label}</h3>
                    <p className="mt-0.5 text-sm text-navy-400">{ind.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <button onClick={() => navigate('/signup')} className="btn-primary btn-lg">
              Start your free trial
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
