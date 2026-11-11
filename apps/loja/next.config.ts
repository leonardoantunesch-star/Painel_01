import type { NextConfig } from 'next';
import { idAnalytics } from './src/lib/medicao';

const analytics = !!idAnalytics(process.env.GA_MEASUREMENT_ID);
const tagHost = analytics ? ' https://www.googletagmanager.com' : '';
const analyticsHosts = analytics ? ' https://www.google-analytics.com https://region1.google-analytics.com' : '';

const seguranca = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: `default-src 'self'; script-src 'self' 'unsafe-inline'${tagHost}; style-src 'self' 'unsafe-inline'; img-src 'self' data:${analyticsHosts}; font-src 'self'; connect-src 'self'${tagHost}${analyticsHosts}; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'` },
];

const config: NextConfig = {
  transpilePackages: ['@eder/db'],
  poweredByHeader: false,
  async headers() { return [{ source: '/(.*)', headers: seguranca }]; },
};
export default config;
