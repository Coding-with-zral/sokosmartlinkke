// Include only a configured HTTPS public API origin in the candidate CSP.
// Never copy complete URLs, query strings, or credentials into response headers.
const publicApiOrigin = (() => {
  try {
    const origin = new URL(process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || '');
    return origin.protocol === 'https:' && !origin.username && !origin.password
      ? origin.origin : '';
  } catch {
    return '';
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Conservative enforcement; stricter fetch/script policy is report-only
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
        { key: "Content-Security-Policy-Report-Only", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com https://*.google.com https://*.googleusercontent.com https://picsum.photos https://fastly.picsum.photos; connect-src 'self' https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com" + (publicApiOrigin ? " " + publicApiOrigin : "") + "; frame-src https://www.google.com https://maps.google.com; worker-src 'self' blob:; media-src 'self' blob:" },
      ],
    }];
  },
  reactStrictMode: true,
  output: !process.env.VERCEL && process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
  images: {
    domains: ['picsum.photos', 'localhost', 'maps.googleapis.com'],
  },
  env: {
    API_URL: process.env.API_URL || 'http://localhost:3001',
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  },
}

module.exports = nextConfig
