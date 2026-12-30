/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@simex/ui", "@simex/types", "@simex/content-schema", "@simex/api-client"],
};

export default nextConfig;
