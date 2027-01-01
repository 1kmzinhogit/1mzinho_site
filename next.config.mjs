/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [new URL('https://api-1kmzinho.onrender.com/catalogo/midias/*')],
  },
  compiler: {
    styledComponents: true
  }
}

export default nextConfig
