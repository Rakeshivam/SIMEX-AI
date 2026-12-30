/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@simex/ui",
    "@simex/types",
    "@simex/api-client",
    "@simex/content-schema",
    "@simex/validation",
    "three",
  ],
};

export default nextConfig;
