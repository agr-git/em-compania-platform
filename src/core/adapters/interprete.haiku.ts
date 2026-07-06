/**
 * AnthropicHaikuInterprete — intérprete de pedidos con Claude Haiku 4.5.
 *
 * Se usa SOLO como fallback cuando el parser determinista no tiene confianza,
 * así se ahorran tokens en los mensajes fáciles. Haiku es barato y rápido
 * ($1/$5 por millón), ideal para extracción estructurada.
 *
 * Robustez:
 * - Fuerza una herramienta con esquema (`tool_choice`) → salida estructurada,
 *   no texto libre; se valida con Zod al recibir.
 * - Cap de longitud del mensaje (evita prompts enormes).
 * - El SDK reintenta 429/5xx automáticamente; ante fallo, lanza y la ingesta
 *   cae al mejor esfuerzo del parser.
 * - La clave vive SOLO en el servidor (`ANTHROPIC_API_KEY`, sin NEXT_PUBLIC_).
 */
import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { InterpretePedidoPort, ItemPedidoInterpretado } from "@/core/ports/interprete-pedido.port";

const MODELO = "claude-haiku-4-5";
const MAX_CHARS = 2000;

const SYSTEM = [
  "Eres el asistente de pedidos de E.M. Compañía, que vende sellos mecánicos,",
  "capacitores y artículos de refrigeración. Recibes un mensaje de WhatsApp de un",
  "cliente y extraes las líneas de pedido: qué producto pide y cuántas unidades.",
  "Reglas: usa el texto del producto tal como lo escribió el cliente (incluye",
  "medidas y códigos); si no indica cantidad, usa 1; ignora saludos y cortesías;",
  "NO inventes productos que no mencione. Devuelve solo las líneas detectadas.",
].join(" ");

const itemsSchema = z.object({
  items: z
    .array(
      z.object({
        consulta: z.string().min(1),
        cantidad: z.coerce.number().int().positive().max(10000).catch(1),
      }),
    )
    .default([]),
});

export class AnthropicHaikuInterprete implements InterpretePedidoPort {
  private client: Anthropic | null = null;

  private getClient(): Anthropic {
    if (!this.client) {
      if (!process.env.ANTHROPIC_API_KEY) {
        throw new Error(
          "ANTHROPIC_API_KEY ausente: requerido con INTERPRETE_ADAPTER=haiku (solo servidor, sin NEXT_PUBLIC_).",
        );
      }
      this.client = new Anthropic();
    }
    return this.client;
  }

  async interpretar(mensaje: string): Promise<ItemPedidoInterpretado[]> {
    const response = await this.getClient().messages.create({
      model: MODELO,
      max_tokens: 1024,
      system: SYSTEM,
      tools: [
        {
          name: "registrar_items",
          description: "Registra las líneas de pedido (producto y cantidad) detectadas en el mensaje.",
          input_schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                description: "Una entrada por producto pedido.",
                items: {
                  type: "object",
                  properties: {
                    consulta: { type: "string", description: "Nombre o código del producto tal como lo pidió el cliente." },
                    cantidad: { type: "integer", description: "Cantidad pedida; 1 si no se especifica." },
                  },
                  required: ["consulta", "cantidad"],
                },
              },
            },
            required: ["items"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "registrar_items" },
      messages: [{ role: "user", content: mensaje.slice(0, MAX_CHARS) }],
    });

    const bloque = response.content.find((b) => b.type === "tool_use");
    if (!bloque || bloque.type !== "tool_use") return [];

    const parsed = itemsSchema.safeParse(bloque.input);
    if (!parsed.success) return [];
    return parsed.data.items.map((i) => ({ consulta: i.consulta.trim(), cantidad: i.cantidad }));
  }
}
