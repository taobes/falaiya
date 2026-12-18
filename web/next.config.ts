import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  trailingSlash: false,
  // Middleware owns trailing-slash handling so /en/ can return a 301 to /
  // instead of Next's built-in 308 to /en first.
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io'}],
  },
  async headers() {
    const securityHeaders = [
      {key: 'X-Content-Type-Options', value: 'nosniff'},
      {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      },
    ];
    // HSTS is only meaningful over HTTPS; Vercel terminates TLS for production.
    if (process.env.NODE_ENV === 'production') {
      securityHeaders.push({key: 'Strict-Transport-Security', value: 'max-age=31536000'});
    }
    return [{source: '/:path*', headers: securityHeaders}];
  },
};

export default withNextIntl(nextConfig);
