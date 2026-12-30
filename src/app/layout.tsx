import type { Metadata, Viewport } from "next";
import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Tutti Gelato", template: "%s | Tutti Gelato" },
  description: "Veja os sabores de hoje e peça seu gelato para retirar ou receber em casa.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Tutti Gelato" },
};
export const viewport: Viewport = { themeColor: "#bcd68a" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
