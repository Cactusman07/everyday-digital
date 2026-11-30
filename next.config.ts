import type { NextConfig } from "next";
import { SITE } from "./lib/site";
import { CMS_MEDIA_ORIGINS, CMS_UPLOADS_PATH } from "./lib/wordpress/images";

/**
 * A static Content Security Policy. Pages are pre-rendered, so nonces aren't
 * possible and Next.js's inline scripts need 'unsafe-inline'; the policy still
 * limits where everything else may load from, post to or be framed by.
 * Vercel Analytics and Speed Insights are served from this origin, WordPress
 * images in post HTML come from the CMS, the contact form posts to Formspree,
 * and Google Analytics (production only, app/layout.tsx) loads from Google
 * Tag Manager and reports to Google Analytics. Preview deployments get no
 * policy, so the Vercel toolbar works.
 */
const GOOGLE_ANALYTICS =
  "https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com";
const isDev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  // Development also needs eval (React's debugging) and the Analytics debug script
  `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${GOOGLE_ANALYTICS} ${CMS_MEDIA_ORIGINS.map((o) => `${o.protocol}://${o.hostname}${o.port && `:${o.port}`}`).join(" ")}`,
  "font-src 'self'",
  `connect-src 'self' https://formspree.io ${GOOGLE_ANALYTICS}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  // Not in development, so the site can be tested over http on a LAN address
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// Security headers for every response.
const securityHeaders = [
  ...(process.env.VERCEL_ENV === "preview"
    ? []
    : [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Production is also reachable at everyday-digital.vercel.app, which search
  // engines can index as a copy of the site. Send it to the real domain.
  // The API stays reachable there, and preview deployments are unaffected.
  async redirects() {
    if (process.env.VERCEL_ENV !== "production") return [];
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: String.raw`.*\.vercel\.app` }],
        destination: `${SITE.url}/:path`,
        permanent: true,
      },
    ];
  },
  // Markdown for AI assistants (app/md/ and /llms.txt): `<page>.md`, or the
  // page's own URL requested with `Accept: text/markdown`.
  async rewrites() {
    const wantsMarkdown = [
      { type: "header" as const, key: "accept", value: ".*text/markdown.*" },
    ];
    const SLUG = "[^/.]+";
    const SECTION = "blog|projects|services";
    return {
      beforeFiles: [
        { source: "/index.md", destination: "/llms.txt" },
        { source: `/:slug(${SLUG}).md`, destination: "/md/:slug" },
        {
          source: `/:section(${SECTION})/:slug(${SLUG}).md`,
          destination: "/md/:section/:slug",
        },
        { source: "/", has: wantsMarkdown, destination: "/llms.txt" },
        {
          source: `/:slug(${SLUG})`,
          has: wantsMarkdown,
          destination: "/md/:slug",
        },
        {
          source: `/:section(${SECTION})/:slug(${SLUG})`,
          has: wantsMarkdown,
          destination: "/md/:section/:slug",
        },
      ],
    };
  },
  images: {
    // next/image may optimise WordPress uploads from these origins only.
    remotePatterns: CMS_MEDIA_ORIGINS.map((o) => ({
      ...o,
      pathname: CMS_UPLOADS_PATH,
    })),
  },
};

export default nextConfig;
