/** @type {import('next').NextConfig} */
const nextConfig = {
  // Help articles used to live at /articles/...; keep old links working.
  async redirects() {
    return [{ source: "/articles/:path*", destination: "/help/:path*", permanent: true }];
  },
};
export default nextConfig;
