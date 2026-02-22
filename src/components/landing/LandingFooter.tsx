import Link from 'next/link';
import { HardHat } from 'lucide-react';

export default function LandingFooter() {
  return (
    <footer className="bg-gray-950 border-t border-white/5">
      <div className="mx-auto max-w-7xl px-6 lg:px-10 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
                <HardHat className="h-5 w-5 text-white" />
              </div>
              <span className="font-display font-bold text-white text-lg tracking-tight">
                Aspirar
              </span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              Modern project tracking for engineering and construction teams. Track phases, tasks,
              and progress — all in one place.
            </p>

          </div>

          {/* Platform links */}
          <div>
            <p className="text-white font-semibold text-sm mb-4">Platform</p>
            <ul className="space-y-2.5">
              {[
                { label: 'Dashboard', href: '/dashboard' },
                { label: 'Projects', href: '/projects' },
                { label: 'Features', href: '#features' },
                { label: 'How It Works', href: '#how-it-works' },
              ].map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="text-gray-400 hover:text-white transition-colors text-sm"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>


        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Aspirar. Built for the builders.</p>
          <div className="flex gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
