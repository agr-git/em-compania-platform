/**
 * Clasificación de errores de World Office para el worker de reintentos.
 * Lógica de dominio PURA (sin I/O): decide si un fallo al crear el documento
 * se reintenta, se manda a la bandeja de corrección del admin, o ya es un
 * éxito idempotente. La consumen el worker (src/features/orders/wo-worker.ts)
 * y —cuando se cablee— el cron que drena el outbox.
 *
 * Fuente: catálogo oficial de errores de la API
 * (ver docs/WORLD-OFFICE-INTEGRATION.md §2.4) y ADR-0004.
 */

export type ClasificacionErrorWO = "reintentable" | "permanente" | "idempotente";

/**
 * Errores de VALIDACIÓN de WO: un dato del documento está mal (tercero,
 * inventario, bodega, prefijo, fecha…). Reintentar con el MISMO payload no
 * ayuda; hay que corregir el dato. Van a la bandeja de corrección del admin.
 */
const ERRORES_PERMANENTES: readonly string[] = [
  "EMPRESA_ERRADA",
  "TERCERO_ERRADO",
  "TERCERO_NO_ENCONTRADO",
  "DIRRECCION_TERCERO_EXTERNO_ERRADO", // (sic) tal como lo devuelve WO
  "INVENTARIO_NO_ENCONTRADO",
  "BODEGA_NO_EXISTE",
  "ERROR_UNIDAD_INVENTARIO",
  "FORMA_PAGO_NO_SOPORTADA",
  "ERROR_MONEDA",
  "PREFIJO_FACTURA_ERRADO",
  "CENTRO_COSTO_NO_EXISTE",
  "ERROR_CLASIFICACION",
  "TIPO_DOCUMENTO_NO_ADMITO_API",
  "ERROR_INGRESO_RENGLONES",
  "RENGLONES_NO_ACTUALIZADO",
  "FECHA_ERRADA",
  "ERROR_DOCUMENTO_ELECTRONICO",
  "MAXIMO_ALCANZADO",
];

/**
 * DUPLICATE_KEY = ya existe un documento con la misma
 * numero+prefijo+idEmpresa+documentoTipo. NO es un error: es la señal de éxito
 * idempotente (§5). El worker lo trata como "el pedido ya está creado".
 */
const CODIGO_IDEMPOTENTE = "DUPLICATE_KEY";

/**
 * Clasifica un código (o mensaje que lo contiene) de error de WO.
 *
 * - `idempotente`  → DUPLICATE_KEY: el pedido ya existe, es un éxito.
 * - `permanente`   → error de validación conocido: no reintentar, corregir.
 * - `reintentable` → transitorio (500 / timeout / rate limit / 401) **o
 *                    desconocido**: reintentar con backoff. Ante la duda se
 *                    reintenta porque la `idempotency_key` impide duplicar, así
 *                    que un pedido nunca se pierde por un fallo pasajero.
 *
 * Usa coincidencia por inclusión para tolerar mensajes envueltos del adapter
 * real (p. ej. "World Office: TERCERO_ERRADO (moreInfo: …)").
 */
export function clasificarErrorWO(codigo: string): ClasificacionErrorWO {
  const c = codigo.trim().toUpperCase();
  if (c.includes(CODIGO_IDEMPOTENTE)) return "idempotente";
  if (ERRORES_PERMANENTES.some((permanente) => c.includes(permanente))) return "permanente";
  return "reintentable";
}
