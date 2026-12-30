export const dynamic = "force-dynamic";

/** Usado pelas telas que se atualizam sozinhas para saber se há conexão. */
export const GET = () => new Response(null, { status: 204 });
