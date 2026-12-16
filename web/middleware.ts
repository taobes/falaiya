import {NextResponse, type NextRequest} from 'next/server';
import createMiddleware from 'next-intl/middleware';
import {routing} from './i18n/routing';

const handleI18nRouting = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const {pathname} = request.nextUrl;
  request.headers.set('x-pathname', pathname);

  // English lives at the root. Keep /en and /en/* working as permanent
  // (301) redirects to the matching root path instead of a canonical prefix.
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const target = pathname.replace(/^\/en(?=\/|$)/, '').replace(/\/+$/, '') || '/';
    const url = new URL(request.url);
    url.pathname = target;
    return NextResponse.redirect(url, 301);
  }

  // Normalize trailing slashes for every other path (skipped in next.config
  // so the /en rule above can return 301 without an intermediate 308).
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const url = new URL(request.url);
    url.pathname = pathname.replace(/\/+$/, '') || '/';
    return NextResponse.redirect(url, 308);
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: [
    '/((?!api|studio|_next|_vercel|assets|favicon\\.ico|.*\\.(?:js|css|map|webp|jpg|jpeg|png|gif|svg|ico|woff2?|ttf|eot|txt|xml|json)$).*)',
  ],
};
