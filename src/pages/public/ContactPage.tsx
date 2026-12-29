import { useState } from 'react';
import { Mail, Phone, MapPin, MessageSquare } from 'lucide-react';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });

  return (
    <div>
      <section className="page-hero">
        <div className="container-dukaan px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="display text-4xl lg:text-5xl text-balance">Talk to us</h1>
          <p className="mt-4 text-lg text-navy-500 max-w-2xl mx-auto">Questions about DUKAAN+? Want a demo? Our team is here to help.</p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-dukaan max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl font-bold text-navy-800">Get in touch</h2>
              <p className="mt-1.5 text-navy-400">We typically respond within one business day.</p>
              <div className="mt-6 space-y-4">
                {[
                  { icon: Mail, label: 'Email', value: 'hello@dukaanplus.in' },
                  { icon: Phone, label: 'Phone', value: '+91 80 4567 8900' },
                  { icon: MapPin, label: 'Office', value: 'Indiranagar, Bengaluru, India 560038' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-navy-50 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-navy-600" />
                    </div>
                    <div>
                      <p className="text-xs text-navy-400">{item.label}</p>
                      <p className="text-sm font-semibold text-navy-800">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-7">
              {submitted ? (
                <div className="text-center py-10">
                  <div className="w-14 h-14 rounded-2xl bg-mint-100 flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-7 h-7 text-mint-600" />
                  </div>
                  <h3 className="text-xl font-bold text-navy-800">Message sent!</h3>
                  <p className="mt-1.5 text-navy-400">We'll get back to you within one business day.</p>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-3.5">
                  <Input label="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Priya Sharma" />
                  <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="priya@business.com" />
                  <Input label="Company (optional)" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Your business name" />
                  <Textarea label="Message" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your business and what you're looking for..." />
                  <Button type="submit" className="w-full">Send message</Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
