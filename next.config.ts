import type { NextConfig } from 'next';

const config: NextConfig = { reactStrictMode: true, poweredByHeader: false, turbopack: { root: __dirname } };
export default config;
