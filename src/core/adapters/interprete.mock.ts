/**
 * InterpreteMockAdapter — activo en el concurso (sin ANTHROPIC_API_KEY).
 *
 * El "fallback" del intérprete degrada con gracia al mismo parser determinista:
 * no gasta tokens y no requiere clave. Cuando el cliente quiera el LLM real,
 * pone `INTERPRETE_ADAPTER=haiku` y el contenedor inyecta el adapter de Haiku
 * en su lugar, sin tocar el dominio.
 */
import { parsearMensajePedido } from "@/core/domain/parse-pedido";
import type { InterpretePedidoPort, ItemPedidoInterpretado } from "@/core/ports/interprete-pedido.port";

export class InterpreteMockAdapter implements InterpretePedidoPort {
  async interpretar(mensaje: string): Promise<ItemPedidoInterpretado[]> {
    return parsearMensajePedido(mensaje).items;
  }
}
