"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";

const LADO = 800;

async function reduzir(arquivo: File): Promise<File> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO / Math.max(img.width, img.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
  // JPG não guarda fundo transparente. Onde não há WebP, o navegador devolve PNG.
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, /png|webp/.test(arquivo.type) ? "image/webp" : "image/jpeg", 0.82));
  if (!blob) throw new Error("sem imagem");
  return new File([blob], "foto", { type: blob.type });
}

export function CampoFoto({ atual, desenho }: { atual: string | null; desenho?: React.ReactNode }) {
  const [previa, setPrevia] = useState(atual && `/foto/${atual}`);
  const [erro, setErro] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div className="campo">
      <span id="rotulo-foto">Foto</span>
      <div className="foto-atual">
      {previa && <img src={previa} alt="Foto do produto" className="previa" />}
      {!previa && desenho && <span className="previa">{desenho}</span>}
      <label className="botao claro escolher-foto"><Camera aria-hidden /> {previa ? "Trocar a foto" : "Escolher foto"}
      <input
        ref={campo} type="file" name="foto" accept="image/*" aria-labelledby="rotulo-foto"
        onChange={async (e) => {
          const arquivo = e.target.files?.[0];
          if (!arquivo) return;
          setErro("");
          try {
            const menor = await reduzir(arquivo);
            const lista = new DataTransfer();
            lista.items.add(menor);
            campo.current!.files = lista.files;
            setPrevia(URL.createObjectURL(menor));
          } catch {
            campo.current!.value = "";
            setErro("Não conseguimos abrir esta foto. Escolha outra, em JPG ou PNG.");
          }
        }}
      /></label>
      </div>
      {!previa && desenho && <small>Ainda sem foto. O site mostra este desenho.</small>}
      {erro && <p className="aviso erro" role="alert">{erro}</p>}
      {atual && <label className="marcar"><input type="checkbox" name="tirar_foto" /> Apagar esta foto</label>}
    </div>
  );
}
