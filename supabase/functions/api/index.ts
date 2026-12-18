import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("LLAVE_SECRETA")!,
  { auth: { persistSession: false } },
);

const CAMPOS = [
  "nombre",
  "categoria",
  "marca_modelo",
  "numero_activo",
  "cantidad",
  "ubicacion",
  "estado",
  "observaciones",
];

// Deja solo los campos que existen en la tabla
function limpiar(datos: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(datos).filter(([campo]) => CAMPOS.includes(campo)),
  );
}

async function manejar(req: Request): Promise<Response> {
  // /api/equipos/5  ->  recurso = "equipos", id = "5"
  const partes = new URL(req.url).pathname.split("/").filter(Boolean);
  const [recurso, id] = partes.slice(partes.indexOf("api") + 1);

  if (recurso !== "equipos") {
    return Response.json({ error: "Ruta no encontrada" }, { status: 404 });
  }

  if (req.method === "GET") {
    const { data, error } = await db.from("equipos").select().order("id");
    if (error) throw error;
    return Response.json(data);
  }

  if (req.method === "POST") {
    const datos = limpiar(await req.json());
    const { data, error } = await db.from("equipos").insert(datos).select().single();
    if (error) throw error;
    return Response.json(data, { status: 201 });
  }

  if (req.method === "PUT" && id) {
    const datos = limpiar(await req.json());
    const { data, error } = await db.from("equipos").update(datos).eq("id", id).select().single();
    if (error) throw error;
    return Response.json(data);
  }

  if (req.method === "DELETE" && id) {
    const { error } = await db.from("equipos").delete().eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Método no permitido" }, { status: 405 });
}

Deno.serve({ hostname: "127.0.0.1", port: 8000 }, async (req) => {
  try {
    return await manejar(req);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "No se pudo completar la operación" }, { status: 500 });
  }
});