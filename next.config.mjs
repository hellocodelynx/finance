/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-dev-fresh" : ".next",
  serverExternalPackages: ["mongoose"]
};

export default nextConfig;
