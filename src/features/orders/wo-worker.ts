import { clasificarErrorWO, type ClasificacionErrorWO } from "@/core/domain/wo-retry";
import type { CrearPedidoWO } from "@/core/ports/world-office.port";
import { getContainer } from "@/lib/container";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Worker de envío a World Office. Es el ÚNICO lugar que llama
 * WorldOfficePort.crearPedido y deja el estado consistente (pedido + wo_outbox).
 *
 * Hoy lo invocan dos entradas: (a) el intento inline al confirmar el pedido
 * —camino rápido del caso feliz— y (b) el reintento manual del admin/vendedor.
 * El objetivo (ADR-0004) es que un tercer invocador —un cron que drena el
 * outbox— lo llame de forma autónoma con backoff, decouplando del todo el clic.
 * Como el worker es la única fuente de verdad del envío, sumar el cron NO
 * cambia esta lógica: solo agrega quién la dispara.
 *
 * Usa el cliente admin (service_role) porque es un proceso de sistema, no una
 * acción sujeta a RLS del usuario final.
 */

export interface EntradaOutbox {
  pedidoId: string;
  idempotencyKey: string;
  payload: CrearPedidoWO;
}

export interface ResultadoProcesamiento {
  ok: boolean;
  woOrderId?: string;
  /** true cuando WO respondió DUPLICATE_KEY y se trató como éxito idempotente. */
  idempotente?: boolean;
  /** Mensaje/código crudo del fallo (solo cuando `ok` es false). */
  error?: string;
  /** Clasificación del fallo para decidir reintento vs. corrección. */
  clasificacion?: ClasificacionErrorWO;
}

/**
 * Procesa UNA entrada del outbox: intenta crear el documento en WO y actualiza
 * `pedidos` + `wo_outbox` según el resultado. Reintentar es seguro: la
 * `idempotency_key` garantiza que WO nunca cree un documento duplicado.
 */
export async function procesarOutbox(entrada: EntradaOutbox): Promise<ResultadoProcesamiento> {
  const admin = createSupabaseAdminClient();
  const { worldOffice } = getContainer();

  try {
    const resultado = await worldOffice.crearPedido(entrada.payload);
    await admin
      .from("pedidos")
      .update({ estado: "enviado_wo", wo_order_id: resultado.woOrderId })
      .eq("id", entrada.pedidoId);
    await admin
      .from("wo_outbox")
      .update({ estado: "sent", sent_at: new Date().toISOString(), last_error: null })
      .eq("idempotency_key", entrada.idempotencyKey);

    return { ok: true, woOrderId: resultado.woOrderId, idempotente: resultado.idempotente };
  } catch (e) {
    const codigo = e instanceof Error ? e.message : String(e);
    const clasificacion = clasificarErrorWO(codigo);

    // Un fallo no se pierde: el payload sigue en el outbox para reintentar. Se
    // guarda la clasificación en `last_error` para la bandeja de corrección
    // del admin (permanente = corregir dato; reintentable = fallo pasajero).
    await admin.from("pedidos").update({ estado: "error" }).eq("id", entrada.pedidoId);
    await admin
      .from("wo_outbox")
      .update({ estado: "failed", last_error: `[${clasificacion}] ${codigo}` })
      .eq("idempotency_key", entrada.idempotencyKey);

    return { ok: false, error: codigo, clasificacion };
  }
}
