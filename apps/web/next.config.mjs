/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@simex/ui", "@simex/types", "@simex/api-client", "@simex/content-schema"],
};

export default nextConfig;
