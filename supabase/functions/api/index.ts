import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("LLAVE_SECRETA")!,
  { auth: { persistSession: false } },
);

type Datos = Record<string, unknown>;

// Por cada tabla: los campos que se pueden guardar y lo que se lee
const TABLAS: Record<string, { campos: string[]; leer: string }> = {
  equipos: {
    campos: [
      "nombre",
      "categoria",
      "marca_modelo",
      "numero_activo",
      "cantidad",
      "ubicacion",
      "estado",
      "observaciones",
    ],
    leer: "*",
  },
  prestamos: {
    campos: [
      "equipo_id",
      "cantidad",
      "persona",
      "correo",
      "prestado_el",
      "devolver_el",
      "devuelto_el",
      "observaciones",
    ],
        leer: "*, equipos(nombre, marca_modelo, numero_activo)",
  },
  peticiones: {
    campos: [
      "articulo",
      "cantidad",
      "motivo",
      "periodo",
      "pedido_por",
      "prioridad",
      "completada_el",
    ],
    leer: "*",
  },
};

// Errores que sí se le muestran a quien usa la página
class Aviso extends Error {}

// Deja solo los campos que existen en la tabla
function limpiar(datos: Datos, campos: string[]): Datos {
  return Object.fromEntries(
    Object.entries(datos).filter(([campo]) => campos.includes(campo)),
  );
}

// Revisar que queden equipos / unidades suficientes para prestar
async function revisarDisponibles(equipoId: unknown, cantidad: unknown) {
  const equipo = await db.from("equipos").select("cantidad").eq("id", equipoId).single();
  if (equipo.error) throw equipo.error;

  const activos = await db.from("prestamos").select("cantidad")
    .eq("equipo_id", equipoId).is("devuelto_el", null);
  if (activos.error) throw activos.error;

  const prestadas = activos.data.reduce((suma, p) => suma + p.cantidad, 0);
  const quedan = equipo.data.cantidad - prestadas;
  if (Number(cantidad) > quedan) {
    throw new Aviso(`No alcanza: quedan ${Math.max(quedan, 0)} disponibles`);
  }
}

async function manejar(req: Request): Promise<Response> {
  // /api/equipos/5  ->  recurso = "equipos", id = "5"
  const partes = new URL(req.url).pathname.split("/").filter(Boolean);
  const [recurso, id] = partes.slice(partes.indexOf("api") + 1);

  if (!Object.hasOwn(TABLAS, recurso ?? "")) {
    return Response.json({ error: "Ruta no encontrada" }, { status: 404 });
  }
  const { campos, leer } = TABLAS[recurso];

  if (req.method === "GET") {
    const { data, error } = await db.from(recurso).select(leer).order("id");
    if (error) throw error;
    return Response.json(data);
  }

  if (req.method === "POST") {
    const datos = limpiar(await req.json(), campos);
    if (recurso === "prestamos") {
      await revisarDisponibles(datos.equipo_id, datos.cantidad);
    }
    const { data, error } = await db.from(recurso).insert(datos).select(leer).single();
    if (error) throw error;
    return Response.json(data, { status: 201 });
  }

  if (req.method === "PUT" && id) {
    const datos = limpiar(await req.json(), campos);
    if (recurso === "prestamos") {
      // El equipo y la cantidad de un préstamo no se cambian
      delete datos.equipo_id;
      delete datos.cantidad;
      // Si se deshace una devolución, hay que revisar que siga disponible
      if (datos.devuelto_el === null) {
        const actual = await db.from("prestamos").select().eq("id", id).single();
        if (actual.error) throw actual.error;
        if (actual.data.devuelto_el) {
          await revisarDisponibles(actual.data.equipo_id, actual.data.cantidad);
        }
      }
    }
    const { data, error } = await db.from(recurso).update(datos).eq("id", id).select(leer).single();
    if (error) throw error;
    return Response.json(data);
  }

  if (req.method === "DELETE" && id) {
    const { error } = await db.from(recurso).delete().eq("id", id);
    if (error?.code === "23503") {
      throw new Aviso('Este equipo tiene préstamos en el historial. Cámbialo a "De baja" en vez de eliminarlo');
    }
    if (error) throw error;
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Método no permitido" }, { status: 405 });
}

// Contraseña compartida del laboratorio (va en el .env o en los secretos de Supabase)
const CLAVE = Deno.env.get("CLAVE_LAB");

// Permite que la página en Vercel le hable a este backend
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-clave",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

async function responder(req: Request): Promise<Response> {
  // Sin la contraseña correcta no se puede leer ni cambiar nada
  if (!CLAVE || req.headers.get("x-clave") !== encodeURIComponent(CLAVE)) {
    return Response.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  try {
    return await manejar(req);
  } catch (error) {
    if (error instanceof Aviso) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: "No se pudo completar la operación" }, { status: 500 });
  }
}

// En Supabase el puerto lo pone Supabase; en tu computador usa el 8000
const opciones = Deno.env.get("SB_REGION") ? {} : { hostname: "127.0.0.1", port: 8000 };

Deno.serve(opciones, async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS });
  }
  const respuesta = await responder(req);
  for (const [nombre, valor] of Object.entries(CORS)) {
    respuesta.headers.set(nombre, valor);
  }
  return respuesta;
});