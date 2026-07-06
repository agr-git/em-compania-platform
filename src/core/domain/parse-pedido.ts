/**
 * Parser determinista de mensajes de pedido (canal WhatsApp).
 *
 * Es dominio PURO (sin I/O): convierte un mensaje en lenguaje natural en
 * líneas `{ consulta, cantidad }` y reporta una **confianza** [0..1]. La
 * ingesta usa este parser primero —gratis, sin tokens— y solo cae al LLM
 * (Haiku, detrás de `InterpretePedidoPort`) cuando la confianza es baja.
 *
 * No resuelve el producto: eso lo hace la búsqueda dual contra el catálogo.
 * Aquí solo separamos "qué pidió" de "cuántos".
 */

export interface ItemParseado {
  consulta: string;
  cantidad: number;
}

export interface ResultadoParse {
  items: ItemParseado[];
  /** [0..1]: fracción de segmentos con producto claro y cantidad explícita. */
  confianza: number;
}

/** Umbral por defecto: por debajo de esto conviene consultar al LLM. */
export const UMBRAL_CONFIANZA = 0.5;

// Palabras-número en español (hasta lo razonable para un pedido de mostrador).
const NUMEROS: Record<string, number> = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  docena: 12, "media docena": 6, par: 2, decena: 10,
};

// Muletillas de saludo/intención que no aportan al producto.
const PREAMBULO =
  /^(hola|buenas|buenos dias|buenas tardes|hey|que mas|qué más|necesito|quiero|me das|me da|regalame|regálame|regaleme|regáleme|por favor|porfa|mandame|mándame|envíame|enviame|me gustaria|me gustaría|para|quisiera|deme|dame)\b[\s,:]*/i;

// Conectores por los que separamos líneas de pedido. Ojo: no cortamos por "/"
// para no romper medidas como 7/8.
const SEPARADORES = /\s*(?:,|;|\n|\by\b|\be\b|\+|\band\b)\s*/i;

function normalizar(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

/** Quita muletillas de saludo/intención al inicio, repetidamente ("hola buenas necesito…"). */
function quitarPreambulo(s: string): string {
  let prev: string;
  let cur = s;
  do {
    prev = cur;
    cur = cur.replace(PREAMBULO, "").trim();
  } while (cur !== prev && cur.length > 0);
  return cur;
}

// Unidades multiplicadoras: "una docena de X" = 12, "dos pares de Y" = 4.
const UNIDADES: Record<string, number> = { docena: 12, docenas: 12, decena: 10, decenas: 10, par: 2, pares: 2 };

/** Extrae la cantidad al inicio de un segmento y devuelve el resto como consulta. */
function extraerCantidad(seg: string): { cantidad: number; resto: string; explicita: boolean } {
  let s = normalizar(seg);
  let explicita = false;

  // "media docena de ..." (caso especial que no encaja en conteo × unidad).
  const mediaDocena = /^media\s+docena\b\s*(?:de\s+)?/i.exec(s);
  if (mediaDocena) {
    return { cantidad: 6, resto: s.slice(mediaDocena[0].length).replace(/^de\s+/i, "").trim(), explicita: true };
  }

  // 1) Conteo inicial: dígitos ("2", "10x") o palabra-número ("dos", "un").
  let conteo: number | null = null;
  const digito = /^(\d{1,6})\s*(?:x|u|und|uds|unidades)?\s*/i.exec(s);
  if (digito) {
    conteo = parseInt(digito[1], 10);
    s = s.slice(digito[0].length).trim();
    explicita = true;
  } else {
    const palabra = /^([a-záéíóú]+)\b\s*/i.exec(s);
    if (palabra && NUMEROS[palabra[1].toLowerCase()] !== undefined) {
      conteo = NUMEROS[palabra[1].toLowerCase()];
      s = s.slice(palabra[0].length).trim();
      explicita = true;
    }
  }

  // 2) Unidad multiplicadora opcional ("docena", "par"): conteo × unidad.
  let cantidad = conteo ?? 1;
  const unidad = /^(docenas?|decenas?|pares?)\b\s*(?:de\s+)?/i.exec(s);
  if (unidad) {
    cantidad = (conteo ?? 1) * (UNIDADES[unidad[1].toLowerCase()] ?? 12);
    s = s.slice(unidad[0].length).trim();
    explicita = true;
  }

  s = s.replace(/^de\s+/i, "").trim();
  return { cantidad: Math.min(Math.max(cantidad, 1), 10000), resto: s, explicita };
}

/**
 * Parsea un mensaje libre en líneas de pedido. No lanza: devuelve lista vacía
 * y confianza 0 si no reconoce nada.
 */
export function parsearMensajePedido(mensaje: string): ResultadoParse {
  if (!mensaje || !mensaje.trim()) return { items: [], confianza: 0 };

  const segmentos = normalizar(mensaje)
    .split(SEPARADORES)
    .map((s) => quitarPreambulo(normalizar(s)))
    .filter((s) => s.length > 0);

  if (segmentos.length === 0) return { items: [], confianza: 0 };

  const items: ItemParseado[] = [];
  let explicitas = 0;

  for (const seg of segmentos) {
    const { cantidad, resto, explicita } = extraerCantidad(seg);
    // Un producto necesita al menos 2 caracteres de descripción/código.
    if (resto.replace(/[^\p{L}\p{N}]/gu, "").length < 2) continue;
    items.push({ consulta: resto, cantidad });
    if (explicita) explicitas += 1;
  }

  if (items.length === 0) return { items: [], confianza: 0 };

  // Confianza: cuánto del mensaje se convirtió en líneas con cantidad explícita.
  // Penaliza segmentos que no produjeron ítem (ruido) y cantidades asumidas.
  const cobertura = items.length / segmentos.length;
  const explicitud = explicitas / segmentos.length;
  const confianza = Number((cobertura * 0.4 + explicitud * 0.6).toFixed(3));

  return { items, confianza };
}
