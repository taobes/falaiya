import path from 'node:path';
import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  trailingSlash: false,
  // D09/D16: self-hosted VPS deployment. The standalone server is started by
  // systemd and proxied by Nginx; no Vercel-specific build output is used.
  output: 'standalone',
  // The app imports ../services/enquiry, outside web/. Trace from the repo root
  // so the standalone bundle contains that package.
  outputFileTracingRoot: path.resolve(process.cwd(), '..'),
  // Nginx owns HTTP compression (gzip/brotli) at the edge. Disabling Next's
  // gzip avoids double compression and lets brotli apply to HTML and assets.
  compress: false,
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
    // HSTS is only meaningful over HTTPS; Nginx terminates TLS on the VPS and
    // owns the edge header. Next keeps its own so direct-origin checks and
    // local production runs still send HSTS.
    if (process.env.NODE_ENV === 'production') {
      securityHeaders.push({key: 'Strict-Transport-Security', value: 'max-age=31536000'});
    }
    return [{source: '/:path*', headers: securityHeaders}];
  },
};

export default withNextIntl(nextConfig);
