'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FolderOpen, ShoppingCart, Landmark } from 'lucide-react';
import clsx from 'clsx';

const ALL_NAV = [
  { href: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard, roles: null },
  { href: '/projects',   label: 'Projects',   icon: FolderOpen,      roles: null },
  { href: '/purchasing', label: 'Purchasing', icon: ShoppingCart,    roles: null },
  { href: '/collection', label: 'Collection', icon: Landmark,        roles: null },
];

// Roles that have restricted nav (accounting can only see purchasing & collection)
const ACCOUNTING_NAV = ['/purchasing', '/collection'];

interface SidebarProps {
  role?: string | null;
}

export default function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();

  const nav = role === 'accounting'
    ? ALL_NAV.filter((item) => ACCOUNTING_NAV.includes(item.href))
    : ALL_NAV.filter((item) => !ACCOUNTING_NAV.includes(item.href));

  return (
    <aside className="hidden md:flex md:w-56 flex-col bg-[#1a1a2e] min-h-screen shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="h-9 w-9 rounded-lg bg-orange-500 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-base leading-none">A</span>
        </div>
        <span className="text-white font-semibold text-base tracking-tight">Aspirar</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-orange-500 text-white'
                  : 'text-gray-400 hover:bg-white/10 hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
