import type { MetadataRoute } from "next";
import { LINHAS, NOME_LINHA } from "@/lib/linhas";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tutti Gelato",
    short_name: "Tutti Gelato",
    description: "Potes de sorvete, potes de açaí e picolés em Cosmópolis e região.",
    categories: ["food", "shopping"],
    lang: "pt-BR",
    id: "/",
    start_url: "/",
    display: "standalone",
    background_color: "#8bd9f5",
    theme_color: "#8bd9f5",
    shortcuts: [
      ...LINHAS.map((l) => ({ name: NOME_LINHA[l].plural, url: `/#${l}`, icons: [{ src: "/icone-192.png", sizes: "192x192" }] })),
      { name: "Minha sacola", url: "/sacola", icons: [{ src: "/icone-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
