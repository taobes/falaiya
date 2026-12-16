import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  trailingSlash: false,
  // Middleware owns trailing-slash handling so /en/ can return a 301 to /
  // instead of Next's built-in 308 to /en first.
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io'}],
  },
};

export default withNextIntl(nextConfig);
