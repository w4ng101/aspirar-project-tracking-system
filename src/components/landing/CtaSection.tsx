import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function CtaSection() {
  return (
    <section className="bg-gray-900 py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="relative rounded-3xl overflow-hidden">
          {/* Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-orange-600 via-orange-500 to-amber-400" />
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&q=40')] bg-cover bg-center opacity-10 mix-blend-overlay" />

          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative z-10 px-10 py-20 text-center">
            <h2 className="font-display text-4xl sm:text-6xl font-bold text-white leading-tight mb-6 text-shadow-lg">
              Ready to take control
              <br />
              of your next project?
            </h2>
            <p className="text-orange-100 text-lg max-w-xl mx-auto mb-10 leading-relaxed">
              Join construction teams already using Aspirar to track smarter and deliver on time.
              No setup fees. No contracts. Just results.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-orange-600 font-bold px-8 py-4 text-base shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all"
              >
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
