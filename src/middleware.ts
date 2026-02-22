import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { ACCOUNTING_ALLOWED_PATHS } from '@/lib/roles';

// Paths that don't require authentication
const PUBLIC_PATHS = new Set(['/', '/login', '/setup']);
const PUBLIC_PREFIXES = ['/_next', '/api/auth', '/api/migrate', '/favicon.ico'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow static files, public pages, and auth API
  if (
    PUBLIC_PATHS.has(pathname) ||
    PUBLIC_PREFIXES.some((p) => pathname.startsWith(p)) ||
    pathname.match(/\.(jpg|jpeg|gif|png|svg|ico|webp|css|js)$/)
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get('auth_token')?.value;

  if (!token) {
    // Redirect to login, preserving the intended destination
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const user = await verifyToken(token);

  if (!user) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Accounting role: restrict to purchasing and collection pages only
  if (user.role === 'accounting') {
    const isAllowed =
      ACCOUNTING_ALLOWED_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/')) ||
      pathname.startsWith('/api/purchasing') ||
      pathname.startsWith('/api/payment-collections') ||
      pathname.startsWith('/api/projects') ||
      pathname.startsWith('/api/invoices') ||
      pathname.startsWith('/api/purchase-orders') ||
      pathname.startsWith('/api/purchase-requests') ||
      pathname.startsWith('/api/suppliers') ||
      pathname.startsWith('/api/deliveries') ||
      pathname.startsWith('/api/accounts-payable') ||
      pathname.startsWith('/api/billing-contracts') ||
      pathname.startsWith('/api/progress-billings');

    if (!isAllowed) {
      return NextResponse.redirect(new URL('/purchasing', req.url));
    }
  }

  // Non-accounting roles: block access to purchasing and collection pages
  if (user.role !== 'accounting') {
    const isAccountingOnly =
      ACCOUNTING_ALLOWED_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/')) ||
      pathname.startsWith('/api/billing-contracts') ||
      pathname.startsWith('/api/progress-billings') ||
      pathname.startsWith('/api/payment-collections') ||
      pathname.startsWith('/api/invoices') ||
      pathname.startsWith('/api/accounts-payable');

    if (isAccountingOnly) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  }

  // Inject user info into request headers for server components and API routes
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-user-id', user.userId);
  requestHeaders.set('x-user-role', user.role);
  requestHeaders.set('x-username', user.username);

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    // Match all paths except static assets
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
