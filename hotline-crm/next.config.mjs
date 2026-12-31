/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', '@libsql/client', '@prisma/adapter-libsql', 'exceljs', 'xlsx'],
  },
};

export default nextConfig;
