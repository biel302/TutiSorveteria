import type { MetadataRoute } from "next";

const manifesto: MetadataRoute.Manifest = {
  id: "/painel",
  name: "Tutti Gelato Equipe",
  short_name: "Tutti Equipe",
  lang: "pt-BR",
  start_url: "/painel",
  scope: "/painel",
  display: "standalone",
  background_color: "#55281a",
  theme_color: "#55281a",
  icons: [
    { src: "/painel-192.png", sizes: "192x192", type: "image/png" },
    { src: "/painel-512.png", sizes: "512x512", type: "image/png" },
    { src: "/painel-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [{ name: "Entregas", url: "/painel/entregas" }, { name: "Estoque", url: "/painel/estoque" }],
};

export const dynamic = "force-static";
export const GET = () => Response.json(manifesto, { headers: { "Content-Type": "application/manifest+json" } });
