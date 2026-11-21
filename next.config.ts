import type { NextConfig } from "next";

// Fully static site: `next build` writes plain HTML/JS/JSON to `out/`,
// deployable to Vercel, GitHub Pages, Cloudflare Pages or any static host.
// Set NEXT_PUBLIC_BASE_PATH (e.g. "/responsabilidade-gerencial") when serving from a sub-path.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
