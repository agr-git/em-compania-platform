import { describe, expect, it } from "vitest";
import { clasificarErrorWO } from "./wo-retry";

describe("clasificarErrorWO", () => {
  it("DUPLICATE_KEY es éxito idempotente, no un error", () => {
    expect(clasificarErrorWO("DUPLICATE_KEY")).toBe("idempotente");
  });

  it("errores de validación conocidos son permanentes (corregir, no reintentar)", () => {
    for (const codigo of [
      "TERCERO_ERRADO",
      "INVENTARIO_NO_ENCONTRADO",
      "PREFIJO_FACTURA_ERRADO",
      "FECHA_ERRADA",
      "TIPO_DOCUMENTO_NO_ADMITO_API",
    ]) {
      expect(clasificarErrorWO(codigo)).toBe("permanente");
    }
  });

  it("transitorios y desconocidos son reintentables (la idempotencia hace seguro reintentar)", () => {
    expect(clasificarErrorWO("HTTP_500")).toBe("reintentable");
    expect(clasificarErrorWO("TIMEOUT")).toBe("reintentable");
    expect(clasificarErrorWO("algo_que_no_esta_en_el_catalogo")).toBe("reintentable");
  });

  it("clasifica aunque el código venga dentro de un mensaje envuelto por el adapter real", () => {
    expect(clasificarErrorWO("World Office respondió: TERCERO_ERRADO (moreInfo: nit no existe)")).toBe(
      "permanente",
    );
  });

  it("no confunde ERROR_DOCUMENTO_ELECTRONICO (permanente) con ERROR_FACTURACION_ELECTRONICA (reintentable)", () => {
    expect(clasificarErrorWO("ERROR_DOCUMENTO_ELECTRONICO")).toBe("permanente");
    expect(clasificarErrorWO("ERROR_FACTURACION_ELECTRONICA")).toBe("reintentable");
  });
});
