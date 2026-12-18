import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Expose the public Supabase URL and anon key to the browser client
  // while allowing simple SUPABASE_* names in Vercel.
  // Never map a service-role key here.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? "",
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
