import { describe, expect, it } from "vitest";
import { parsearMensajePedido, UMBRAL_CONFIANZA } from "./parse-pedido";

describe("parsearMensajePedido", () => {
  it("mensaje claro: separa productos y cantidades con alta confianza (usa parser, sin LLM)", () => {
    const r = parsearMensajePedido("2 sellos mecánicos de 7/8 y un capacitor de 40 uF");
    expect(r.items).toEqual([
      { consulta: "sellos mecánicos de 7/8", cantidad: 2 },
      { consulta: "capacitor de 40 uF", cantidad: 1 },
    ]);
    expect(r.confianza).toBeGreaterThanOrEqual(UMBRAL_CONFIANZA);
  });

  it("quita el saludo/intención inicial", () => {
    const r = parsearMensajePedido("Hola buenas, necesito 3 capacitores");
    expect(r.items).toEqual([{ consulta: "capacitores", cantidad: 3 }]);
  });

  it("entiende dígitos, palabras-número, docena y media docena", () => {
    expect(parsearMensajePedido("dos sellos").items[0]).toEqual({ consulta: "sellos", cantidad: 2 });
    expect(parsearMensajePedido("una docena de tornillos").items[0]).toEqual({ consulta: "tornillos", cantidad: 12 });
    expect(parsearMensajePedido("media docena de empaques").items[0]).toEqual({ consulta: "empaques", cantidad: 6 });
    expect(parsearMensajePedido("10x rodamientos").items[0]).toEqual({ consulta: "rodamientos", cantidad: 10 });
  });

  it("sin cantidad explícita asume 1 pero baja la confianza (candidato a LLM)", () => {
    const r = parsearMensajePedido("sellos y capacitores");
    expect(r.items).toEqual([
      { consulta: "sellos", cantidad: 1 },
      { consulta: "capacitores", cantidad: 1 },
    ]);
    expect(r.confianza).toBeLessThan(UMBRAL_CONFIANZA);
  });

  it("mensaje ruidoso/ambiguo → confianza baja (cae al LLM)", () => {
    const r = parsearMensajePedido("hola quiero hacer un pedido para mi taller esta semana");
    expect(r.confianza).toBeLessThan(UMBRAL_CONFIANZA);
  });

  it("mensaje vacío → sin ítems, confianza 0", () => {
    expect(parsearMensajePedido("   ")).toEqual({ items: [], confianza: 0 });
  });

  it("acota cantidades absurdas al rango válido", () => {
    expect(parsearMensajePedido("999999 sellos").items[0]).toEqual({ consulta: "sellos", cantidad: 10000 });
  });
});
