import "server-only";

import { calcularTotales, totalLinea } from "@/core/domain/cotizacion";
import { getContainer } from "@/lib/container";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getWhatsappConfig } from "./config";
import { resolverItemsMensaje } from "./resolver-items";

/**
 * Ingesta de un pedido por WhatsApp → crea una COTIZACIÓN borrador que un
 * vendedor revisa (no un pedido). Punto único que comparten el webhook de Kapso
 * (`/api/whatsapp/pedido`) y el simulador del panel admin ("Probar el canal").
 *
 * Acepta ítems ya estructurados (los manda el agente) o un mensaje libre, que
 * se resuelve con la cascada parser→LLM (`resolver-items`). El producto siempre
 * se busca en el catálogo real (búsqueda dual): nada de SKUs inventados.
 */
export interface IngestInput {
  mensaje?: string;
  items?: { consulta: string; cantidad: number }[];
  telefono?: string;
  /** Marca la cotización como prueba en la auditoría (simulador del admin). */
  esPrueba?: boolean;
}

export interface LineaIngesta {
  codigo: string;
  descripcion: string;
  cantidad: number;
  total: number;
}

export interface IngestResult {
  ok: boolean;
  error?: string;
  cotizacionId?: string;
  numero?: string;
  total?: number;
  lineas: LineaIngesta[];
  noEncontrados: string[];
  via: "parser" | "llm" | "items";
}

export async function ingestarPedidoWhatsapp(input: IngestInput): Promise<IngestResult> {
  const sb = createSupabaseAdminClient();
  const config = await getWhatsappConfig(sb);

  // 1. Resolver qué se pidió: ítems directos o mensaje libre (cascada).
  let items = input.items ?? [];
  let via: IngestResult["via"] = "items";
  if ((!items || items.length === 0) && input.mensaje) {
    const resuelto = await resolverItemsMensaje(input.mensaje, getContainer().interprete);
    items = resuelto.items;
    via = resuelto.via;
  }
  if (!items || items.length === 0) {
    return { ok: false, error: "No se reconoció ningún producto.", lineas: [], noEncontrados: [], via };
  }

  // 2. Cliente y vendedor del canal.
  const { data: cliente } = await sb
    .from("clientes")
    .select("id, descuento_default")
    .eq("nombre", "Canal WhatsApp")
    .maybeSingle();
  if (!cliente) {
    return { ok: false, error: "Cliente 'Canal WhatsApp' no configurado.", lineas: [], noEncontrados: [], via };
  }
  const { data: vendedor } = await sb
    .from("profiles")
    .select("id")
    .eq("email", config.vendedorEmail)
    .maybeSingle();
  if (!vendedor) {
    return { ok: false, error: "Vendedor por defecto no encontrado.", lineas: [], noEncontrados: [], via };
  }

  // 3. Resolver cada ítem contra el catálogo real (búsqueda dual).
  const descuento = Number(cliente.descuento_default);
  const lineas: {
    producto_id: string;
    codigo_contable_snap: string;
    descripcion_snap: string;
    cantidad: number;
    precio_unitario: number;
    descuento_pct: number;
    total_linea: number;
  }[] = [];
  const noEncontrados: string[] = [];

  for (const it of items) {
    const cantidad = Math.min(Math.max(Math.round(Number(it.cantidad) || 1), 1), 10000);
    const { data: match } = await sb.rpc("buscar_productos", {
      termino: it.consulta,
      limite: 1,
      desplazamiento: 0,
    });
    const p = (match ?? [])[0];
    if (!p) {
      noEncontrados.push(it.consulta);
      continue;
    }
    const precio = Number(p.precio_lista);
    lineas.push({
      producto_id: p.id,
      codigo_contable_snap: p.codigo_contable,
      descripcion_snap: p.descripcion,
      cantidad,
      precio_unitario: precio,
      descuento_pct: descuento,
      total_linea: totalLinea({ cantidad, precioUnitario: precio, descuentoPct: descuento }),
    });
  }

  if (lineas.length === 0) {
    return { ok: false, error: "No se reconoció ningún producto.", lineas: [], noEncontrados, via };
  }

  // 4. Crear la cotización borrador + líneas + auditoría.
  const totales = calcularTotales(
    lineas.map((l) => ({ cantidad: l.cantidad, precioUnitario: l.precio_unitario, descuentoPct: l.descuento_pct })),
  );

  const { data: cot, error } = await sb
    .from("cotizaciones")
    .insert({
      vendedor_id: vendedor.id,
      cliente_id: cliente.id,
      estado: "enviada",
      subtotal: totales.subtotal,
      total: totales.total,
    })
    .select("id")
    .single();
  if (error || !cot) {
    return { ok: false, error: "No se pudo crear la cotización.", lineas: [], noEncontrados, via };
  }

  await sb.from("cotizacion_items").insert(lineas.map((l) => ({ ...l, cotizacion_id: cot.id })));
  await sb.from("audit_log").insert({
    actor_id: vendedor.id,
    accion: input.esPrueba ? "cotizacion_whatsapp_prueba" : "cotizacion_whatsapp",
    entidad: "cotizacion",
    entidad_id: cot.id,
    payload: { telefono: input.telefono ?? null, via, no_encontrados: noEncontrados, prueba: input.esPrueba ?? false },
  });

  return {
    ok: true,
    cotizacionId: cot.id,
    numero: String(cot.id).slice(0, 8),
    total: totales.total,
    lineas: lineas.map((l) => ({
      codigo: l.codigo_contable_snap,
      descripcion: l.descripcion_snap,
      cantidad: l.cantidad,
      total: l.total_linea,
    })),
    noEncontrados,
    via,
  };
}
