import type { Metadata, Viewport } from "next";
import "./painel.css";

export const viewport: Viewport = { themeColor: "#55281a" };
// Manifesto próprio: o painel instala como um segundo aplicativo, separado do da loja.
export const metadata: Metadata = { manifest: "/painel/app.webmanifest", appleWebApp: { title: "Tutti Equipe" }, title: { default: "Painel da loja", template: "%s | Painel" }, robots: { index: false } };

export default function LayoutPainel({ children }: { children: React.ReactNode }) {
  return <div className="painel">{children}</div>;
}
