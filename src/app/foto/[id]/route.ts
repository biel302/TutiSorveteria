import { lerFoto } from "@/lib/fotos";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const foto = await lerFoto((await params).id);
  if (!foto) return new Response("Foto não encontrada", { status: 404 });
  return new Response(new Uint8Array(foto.dados), {
    headers: { "Content-Type": foto.tipo, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
