# ADR-0004: Worker de envío a World Office extraído; cron asíncrono diferido

- **Estado:** Aceptado
- **Fecha:** 2026-07-02
- **Decisores:** Equipo (refactor de confiabilidad del outbox)

## Contexto

La regla de arquitectura del repo prohíbe **"escribir a World Office síncronamente con
el clic del usuario (debe pasar por outbox)"** (`.claude/rules/architecture.md`), y
`WORLD-OFFICE-INTEGRATION.md §6` promete un **worker con backoff** que drena el outbox de
forma autónoma.

La implementación real no cumplía del todo esa promesa: `convertirEnPedido` encolaba en
`wo_outbox` **pero además llamaba `worldOffice.crearPedido` inline**, dentro del mismo
request del clic, y `reintentarEnvioWO` **repetía** esa misma lógica de envío. Es decir:
el patrón outbox estaba a medias y la lógica de envío estaba duplicada.

Restricciones que condicionan la decisión:

- **Concurso:** World Office corre en `mock` (responde al instante, nunca falla), así que
  hoy no hay diferencia de comportamiento observable entre síncrono y asíncrono.
- **Base de datos compartida:** Preview y Producción de Vercel apuntan al **mismo**
  Supabase (ver `DEPLOYMENT.md`). Una migración toca producción → debe coordinarse.
- **Hosting serverless:** Vercel no corre procesos de fondo permanentes; un worker
  autónomo exige un **scheduler** (cron de Vercel —según plan— o `pg_cron` de Supabase).

## Decisión

Partir el trabajo en dos pasos y ejecutar **solo el primero** ahora:

1. **(Este ADR, hecho)** Extraer el envío a un **worker único y reutilizable**
   `procesarOutbox` (`src/features/orders/wo-worker.ts`), fuente de verdad del envío a WO
   y de dejar `pedidos` + `wo_outbox` consistentes. Lo invocan hoy el intento inline
   (camino rápido) y el reintento manual; mañana lo invocará el cron **sin cambiar su
   lógica**. La **clasificación de errores** (reintentable / permanente / idempotente) se
   modela como dominio puro y testeado (`src/core/domain/wo-retry.ts`), anclada al
   catálogo oficial de errores de WO (§2.4).

2. **(Diferido, futuro PR)** Añadir el **cron que drena el outbox** de forma autónoma,
   con la migración de columnas de reintento y el backoff. Esto decoupla del todo el
   clic (el envío inline pasa a ser una optimización opcional, no la vía principal).

## Alternativas consideradas

| Opción | Pros | Contras |
|---|---|---|
| **A. Extraer worker + ADR ahora; cron después (elegida)** | Cero riesgo (no toca BD ni producción); elimina la duplicación y la contradicción de "no llamar WO en el clic" queda encapsulada en un solo punto listo para el cron; la parte con lógica (clasificación) queda testeada | El envío inline sigue existiendo como camino rápido: el desacople total llega con el paso 2 |
| B. Construir ya el cron completo + migración | Cumple la promesa de punta a punta; más vistoso | Toca la **BD compartida con producción** (coordinar); el cron **no es verificable** en este entorno (sin despliegue); mayor riesgo para un beneficio nulo mientras WO es mock |
| C. Solo documentar (ADR sin código) | Mínimo esfuerzo | Deja la duplicación y la deuda en el código; no aprovecha que el refactor es de bajo riesgo |

## Diseño del paso 2 (para cuando se cablee el cron)

Documentado aquí para que el worker no cambie al sumarlo:

- **Scheduler:** preferir **`pg_cron` de Supabase** sobre el cron de Vercel — no depende
  del plan de Vercel y vive junto a los datos. Dispara cada ~1 min un endpoint interno
  (p. ej. `POST /api/jobs/drenar-outbox`, protegido con token de servicio) o una función
  que seleccione entradas `pending`/`failed` elegibles y llame a `procesarOutbox`.
- **Migración de reintentos** (nueva, versionada en `supabase/migrations/`):
  `wo_outbox.proximo_intento_at timestamptz`, `wo_outbox.max_intentos int default 5`, e
  incremento real de `intentos` por intento. Actualizar `DATA-MODEL.md` y las RLS de la
  tabla en el mismo cambio.
- **Backoff:** exponencial con techo (p. ej. base 1 s → cap 5 min) + jitter, usando
  `intentos` y `proximo_intento_at`. Cálculo como dominio puro y testeado.
- **Selección elegible:** `estado in ('pending','failed')` **y**
  `clasificacion != 'permanente'` (los permanentes van a la bandeja de corrección del
  admin, no se reintentan) **y** `proximo_intento_at <= now()` **y**
  `intentos < max_intentos`.
- **Notificación al contable:** debe dispararse cuando el pedido llega a WO **por
  cualquier vía** (inline o cron); hoy vive en `convertirEnPedido` tras el éxito inline.
  Al sumar el cron, mover ese disparo a que dependa del éxito del worker, con guarda de
  "notificar una sola vez" (ya existe una fila en `notificaciones` por pedido).

## Consecuencias

- **Positivas:** una sola ruta de envío a WO (sin duplicación); la contradicción con la
  regla de arquitectura queda aislada en un punto listo para el cron; la clasificación de
  errores es dominio puro verificable; el paso 2 es aditivo y no reescribe nada.
- **Negativas / costos asumidos:** el envío inline persiste como camino rápido hasta el
  paso 2, así que el desacople total del clic aún no ocurre; un pedido que falle queda en
  `error` a la espera de reintento **manual** hasta que exista el cron.
- **Docs/código actualizados a raíz de esta decisión:** `WORLD-OFFICE-INTEGRATION.md §6`
  (estado real del worker), `src/features/orders/actions.ts` (usa el worker),
  `src/features/orders/wo-worker.ts` y `src/core/domain/wo-retry.ts` (+ su test) nuevos.

## Notas

- Idempotencia: el reintento (manual o por cron) reusa la **misma** `idempotency_key`, así
  que WO nunca crea un documento duplicado (`DUPLICATE_KEY` = éxito idempotente, §5).
- Fuente de la clasificación de errores: catálogo oficial de errores de la API en
  `WORLD-OFFICE-INTEGRATION.md §2.4`.
