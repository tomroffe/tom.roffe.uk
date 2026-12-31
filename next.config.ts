import type { NextConfig } from "next";
import withFlowbiteReact from "flowbite-react/plugin/nextjs";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The site's own images are SVGs, which the optimiser cannot shrink. Leaving
  // it off also removes the /_next/image endpoint as an attack surface.
  images: { unoptimized: true },
  // Read at startup by db/migrate.ts, so tracing does not find them itself.
  outputFileTracingIncludes: { "/*": ["./db/migrations/**/*"] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return {
      // Before public files: a PDF uploaded in the admin area wins over the
      // one in public/, which is the fallback.
      beforeFiles: [
        {
          source: "/tom-roffe-cv-:style(modern|professional|simple).pdf",
          destination: "/cv/pdf/:style",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.tom.roffe.uk" }],
        destination: "https://tom.roffe.uk/:path*",
        permanent: true,
      },
    ];
  },
};

export default withFlowbiteReact(nextConfig);
