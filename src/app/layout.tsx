import type { Metadata, Viewport } from "next";
import "@fontsource-variable/aleo/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./globals.css";
import { GUARDAR_CONVITE } from "@/components/guardar-convite";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Tutti Gelato, sorveteria em Cosmópolis", template: "%s | Tutti Gelato" },
  description: "Sorvetes, açaí, picolés e polpas de frutas em Cosmópolis. Escolha pelo site e fale com a gente.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Tutti Gelato", images: ["/fachada.jpg"] },
};
export const viewport: Viewport = { themeColor: "#8bd9f5" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body><script dangerouslySetInnerHTML={{ __html: GUARDAR_CONVITE }} />{children}</body>
    </html>
  );
}
