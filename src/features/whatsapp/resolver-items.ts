/**
 * Cascada de interpretación: parser determinista primero, LLM como fallback.
 *
 * 1. Corre el parser (gratis, sin tokens). Si su confianza ≥ umbral, se usa.
 * 2. Si no, pide al `InterpretePedidoPort` (Haiku en prod, parser-mock en
 *    concurso). Si el LLM no devuelve nada útil, se queda con lo del parser.
 *
 * Así solo se gastan tokens en mensajes ambiguos, no en los fáciles.
 */
import { parsearMensajePedido, UMBRAL_CONFIANZA } from "@/core/domain/parse-pedido";
import type { InterpretePedidoPort, ItemPedidoInterpretado } from "@/core/ports/interprete-pedido.port";

export interface ResolucionItems {
  items: ItemPedidoInterpretado[];
  /** Qué ruta resolvió el mensaje (para auditoría y para el demo). */
  via: "parser" | "llm";
  confianzaParser: number;
}

export async function resolverItemsMensaje(
  mensaje: string,
  interprete: InterpretePedidoPort,
): Promise<ResolucionItems> {
  const { items, confianza } = parsearMensajePedido(mensaje);

  if (items.length > 0 && confianza >= UMBRAL_CONFIANZA) {
    return { items, via: "parser", confianzaParser: confianza };
  }

  try {
    const llmItems = await interprete.interpretar(mensaje);
    if (llmItems.length > 0) {
      return { items: llmItems, via: "llm", confianzaParser: confianza };
    }
  } catch (e) {
    // El LLM falló (sin clave, red, rate limit): degradamos al parser.
    console.error("[whatsapp] interprete falló, usando parser:", e instanceof Error ? e.message : e);
  }

  return { items, via: "parser", confianzaParser: confianza };
}
