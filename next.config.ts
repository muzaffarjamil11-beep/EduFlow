import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // The online database is switched on when the server has its secret key. The key itself never reaches the browser.
  env: { NEXT_PUBLIC_CLOUD: process.env.SUPABASE_SECRET_KEY ? '1' : '' },
};

export default config;
