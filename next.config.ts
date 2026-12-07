import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its wasm/data files via import.meta.url, which bundling breaks; load it from node_modules instead.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Migrations are read from ./drizzle at runtime; make sure Vercel ships them with every function.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  experimental: {
    serverActions: {
      // Uploads are capped at 4 MB (Vercel rejects bodies over 4.5 MB); leave room for multipart overhead.
      bodySizeLimit: "4.5mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
