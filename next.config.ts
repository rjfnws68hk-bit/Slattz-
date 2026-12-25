import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "nodemailer"],
  transpilePackages: ["leaflet"],
};

export default nextConfig;
