import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tutti Gelato",
    short_name: "Tutti Gelato",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#8bd9f5",
    theme_color: "#8bd9f5",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Painel da loja", url: "/painel" }],
  };
}
