/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,
  // Conservative enforcement; stricter fetch/script policy is report-only
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
        { key: "Content-Security-Policy-Report-Only", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com https://*.google.com https://*.googleusercontent.com https://picsum.photos https://fastly.picsum.photos; connect-src 'self' https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com; frame-src https://www.google.com https://maps.google.com; worker-src 'self' blob:; media-src 'self' blob:" },
      ],
    }];
  },
  reactStrictMode: true,
  output: !process.env.VERCEL && process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
  images: {
    domains: ['picsum.photos', 'localhost', 'maps.googleapis.com'],
  },
  env: {
    API_URL: '',
    NEXT_PUBLIC_API_URL: '',
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: '',
  },
}

module.exports = nextConfig
