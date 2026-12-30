"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";

const LADO = 800;

async function reduzir(arquivo: File): Promise<File> {
  const img = await createImageBitmap(arquivo);
  const lado = Math.min(img.width, img.height);
  const tela = document.createElement("canvas");
  tela.width = tela.height = Math.min(LADO, lado);
  // Corta no centro, em quadrado: é como a foto aparece no site.
  tela.getContext("2d")!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, tela.width, tela.height);
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.82));
  if (!blob) throw new Error("sem imagem");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

export function CampoFoto({ atual }: { atual: string | null }) {
  const [previa, setPrevia] = useState(atual && `/foto/${atual}`);
  const [erro, setErro] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div className="campo">
      <span id="rotulo-foto">Foto</span>
      {previa && <img src={previa} alt="Foto do produto" className="previa" />}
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
      {erro && <p className="aviso erro" role="alert">{erro}</p>}
      {atual && <label className="marcar"><input type="checkbox" name="tirar_foto" /> Tirar a foto</label>}
    </div>
  );
}
