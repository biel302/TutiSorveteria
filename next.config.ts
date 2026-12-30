import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // O servidor de arquivos da Hostinger devolve 404 para nomes como "(loja)/pedido/[token]".
  webpack(config, { dev, isServer }) {
    if (!dev && !isServer) {
      config.output.filename = ({ chunk }: { chunk: { name?: string } }) =>
        `static/chunks/${(chunk.name ?? "parte").replace(/[^\w/-]/g, "")}-[contenthash].js`;
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // O link do pedido dá acesso aos dados dele: não vaza para outros sites.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};
export default config;
