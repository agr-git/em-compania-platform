/**
 * Puerto de interpretación de pedidos en lenguaje natural.
 *
 * El dominio no sabe si detrás hay un LLM (Haiku), un parser o cualquier otra
 * cosa: pide `interpretar(mensaje)` y recibe líneas `{ consulta, cantidad }`.
 * Igual que WorldOfficePort: mock en el concurso, Haiku en producción, y
 * cambiar entre ambos es una env var (`INTERPRETE_ADAPTER`).
 *
 * Importante (robustez): el intérprete SOLO estructura el pedido. NUNCA inventa
 * productos — el match real lo hace la búsqueda dual contra el catálogo. Así,
 * si el intérprete se equivoca, el producto simplemente no se encuentra y queda
 * para revisión del vendedor; nunca entra un SKU alucinado a un pedido.
 */

export interface ItemPedidoInterpretado {
  /** Texto o código del producto tal como lo pidió el cliente. */
  consulta: string;
  /** Cantidad; 1 si no se especificó. */
  cantidad: number;
}

export interface InterpretePedidoPort {
  interpretar(mensaje: string): Promise<ItemPedidoInterpretado[]>;
}
