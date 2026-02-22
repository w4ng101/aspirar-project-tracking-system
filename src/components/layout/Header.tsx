'use client';

import { useRouter } from 'next/navigation';
import { HardHat, LogOut, Shield, User } from 'lucide-react';
import type { SessionUser } from '@/lib/auth';
import { getRoleLabel, getRoleColor } from '@/lib/roles';

interface Props {
  user: SessionUser | null;
}

export default function Header({ user }: Props) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4">
      {/* Mobile logo */}
      <div className="flex items-center gap-2 md:hidden">
        <HardHat className="h-5 w-5 text-orange-500" />
        <span className="font-semibold text-gray-900 text-sm">Aspirar</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        {user && (
          <>
            {/* Role badge */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1">
              {user.role === 'admin' ? (
                <Shield className="h-3.5 w-3.5 text-orange-500" />
              ) : (
                <User className="h-3.5 w-3.5 text-blue-500" />
              )}
              <span className="text-xs font-medium text-gray-600">{user.username}</span>
              <span className={`text-xs font-semibold ${getRoleColor(user.role)}`}>
                · {getRoleLabel(user.role)}
              </span>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}

