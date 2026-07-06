import { NextResponse } from "next/server";
import { z } from "zod";
import { getWhatsappConfig } from "@/features/whatsapp/config";
import { ingestarPedidoWhatsapp } from "@/features/whatsapp/ingest";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Ingesta de pedidos por WhatsApp (canal Kapso). WhatsApp = "otra cara" del mismo
 * backend: crea una COTIZACIÓN borrador (revisable por un vendedor), no un pedido.
 * Autenticado con el token del canal (tabla `whatsapp_config`, gestionable desde
 * el panel admin), no con sesión de usuario.
 *
 * Body: acepta `{ items: [{ consulta, cantidad }] }` (el agente ya estructuró) o
 * `{ mensaje }` (texto libre → cascada parser→LLM). `telefono` opcional.
 */
const bodySchema = z
  .object({
    telefono: z.string().optional(),
    mensaje: z.string().min(1).max(2000).optional(),
    items: z
      .array(
        z.object({
          consulta: z.string().min(1),
          cantidad: z.coerce.number().positive().max(10000).default(1),
        }),
      )
      .optional(),
  })
  .refine((b) => (b.items && b.items.length > 0) || (b.mensaje && b.mensaje.trim().length > 0), {
    message: "Envía `items` o `mensaje`.",
  });

export async function POST(req: Request) {
  const sb = createSupabaseAdminClient();
  const config = await getWhatsappConfig(sb);

  if (!config.habilitado) {
    return NextResponse.json({ error: "Canal WhatsApp deshabilitado" }, { status: 403 });
  }
  // Aceptamos el token de la config en BD o el `WHATSAPP_INGEST_TOKEN` de env
  // (compatibilidad con el agente Kapso que aún use el token original). Cualquiera
  // válido autoriza; ambos son secretos de servidor.
  const auth = req.headers.get("authorization");
  const envToken = process.env.WHATSAPP_INGEST_TOKEN;
  const autorizado =
    (config.ingestToken && auth === `Bearer ${config.ingestToken}`) || (envToken && auth === `Bearer ${envToken}`);
  if (!autorizado) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const result = await ingestarPedidoWhatsapp({
    mensaje: parsed.data.mensaje,
    items: parsed.data.items,
    telefono: parsed.data.telefono,
  });

  if (!result.ok) {
    // 200 con ok:false para errores de negocio (producto no reconocido); 500 solo
    // si algo de infraestructura falló al crear la cotización.
    const status = result.error?.includes("cotización") ? 500 : 200;
    return NextResponse.json({ ok: false, error: result.error, no_encontrados: result.noEncontrados }, { status });
  }

  return NextResponse.json({
    ok: true,
    cotizacion_id: result.cotizacionId,
    total: result.total,
    via: result.via,
    lineas: result.lineas,
    no_encontrados: result.noEncontrados,
    agotados: result.agotados,
  });
}
