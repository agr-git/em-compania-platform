# Canal de WhatsApp (Kapso)

> El negocio ya toma pedidos por WhatsApp (fotos/audios) — en vez de pelear contra ese
> hábito, lo **absorbemos**: un agente en WhatsApp (Kapso) conectado al **mismo backend**
> (arquitectura de puertos, `ARCHITECTURE.md` · `ROADMAP.md §B4`). Es un **extra vendible**
> sobre el core del concurso.

## Capacidades del canal

| # | Capacidad | Estado | Endpoint / tool |
|---|---|---|---|
| 1 | **Tomar pedido → cotización borrador** | ✅ implementado | `POST /api/whatsapp/pedido` · tool `crear_cotizacion` |
| 2 | **Consultar catálogo / precios** | 🔶 por implementar | `GET /api/catalogo` · tool `consultar_catalogo` |
| 3 | **Resumen (dashboard) para el admin** | 🔶 por implementar | `GET /api/whatsapp/resumen` · tool `resumen_semanal` |

> El middleware ya exime `/api/whatsapp`, `/api/catalogo` y `/api/cron` de la sesión
> (`src/lib/supabase/middleware.ts`) — la capacidad 2 quedó **preparada** ahí; falta el endpoint.

## Arquitectura

```
Cliente (WhatsApp, texto)                    Admin (WhatsApp)
   │                                             │
   ▼                                             ▼
Número Kapso (inbound) ──► Workflow Kapso "whatsapp-pedidos" (agente LLM)
                              │  tools:
                              │   • crear_cotizacion(items)   → POST /api/whatsapp/pedido
                              │   • consultar_catalogo(q)      → GET  /api/catalogo?q=
                              │   • resumen_semanal()          → GET  /api/whatsapp/resumen (admin)
                              ▼
                         Endpoints en Vercel (token propio) → mismo dominio/Supabase
                              │ cotización: cliente "Canal WhatsApp", revisa un vendedor
                              │ catálogo: búsqueda dual (buscar_productos)
                              │ resumen: mismas métricas del digesto semanal
```

Todos los endpoints se autentican con **token propio** (Bearer), no con sesión de usuario.

---

## Capacidad 1 — Tomar pedido → cotización (✅ implementado)

Crea una **cotización borrador** (no un pedido: no toca World Office) para revisión humana.
El producto se resuelve con la **búsqueda dual**, así "sello 7/8" o "capacitor de 40" hacen match.

`POST /api/whatsapp/pedido` (`src/app/api/whatsapp/pedido/route.ts`)
```jsonc
// Headers: Authorization: Bearer <WHATSAPP_INGEST_TOKEN>
{ "telefono": "+57300...", "items": [ { "consulta": "sello 7/8", "cantidad": 2 } ] }
// 200
{ "ok": true, "cotizacion_id": "...", "total": 97000,
  "lineas": [ { "codigo": "0100178", "descripcion": "...", "cantidad": 2, "total": 97000 } ],
  "no_encontrados": [] }
```
Sin token → **401**. La cotización queda en *Mis cotizaciones* del vendedor `WHATSAPP_VENDEDOR_EMAIL`,
cliente **"Canal WhatsApp"**.

## Capacidad 2 — Consultar catálogo / precios (🔶 por implementar)

Para "¿tienen sellos de 7/8?", "¿precio del capacitor de 40?", "mándame el catálogo".

**Endpoint propuesto:** `GET /api/catalogo?q=<término>` (público de solo-lectura, exento en middleware).
- Reusa `buscar_productos(q)` → devuelve JSON: `[{ codigo, descripcion, categoria, precio, stock }]`.
- Sin `q`: lista por familia (o link a un PDF del catálogo — opcional, ver go-live).

**Tool Kapso:** `consultar_catalogo(q)` → GET al endpoint. El agente formatea la respuesta en
texto legible ("Sello 7/8 · $48.500 · 12 disp."). Reutiliza la misma búsqueda dual del sitio.

## Capacidad 3 — Resumen / dashboard para el admin (🔶 por implementar)

El **tablero** in-app (`/admin/tablero`) y el **digesto semanal** (cron `weekly-digest`, hoy por
email vía `NotificationPort`) ya calculan las métricas (`NotificacionDigestoSemanal`:
pedidos, facturados, pendientes, errores, ingresos, top vendedores, urgentes).

**Endpoint propuesto:** `GET /api/whatsapp/resumen` (token propio) → reusa esas métricas y las
devuelve en texto para WhatsApp.

**Tool Kapso:** `resumen_semanal()` — **gateado a admin** (por el teléfono entrante). El admin
escribe "dame el resumen de la semana" → el agente responde con los KPIs.
Opción adicional: que el cron `weekly-digest` **también** despache por WhatsApp (agregar un
`WhatsappNotificationAdapter` detrás de `NotificationPort`, coherente con la arquitectura).

---

## Configuración (tokens — deben ser IDÉNTICOS en ambos lados)

El header que manda Kapso (`Authorization: Bearer {{vars.ingest_token}}`) debe coincidir con el
token que valida el endpoint. Ambos son **dashboard-only** (no se pueden setear por API/CLI).

**1) Vercel** → proyecto **em-compania-platform** → *Settings → Environment Variables* →
`WHATSAPP_INGEST_TOKEN` = `<token>` (Production) → **Redeploy**.
**2) Kapso** → workflow **whatsapp-pedidos** → *Variables* → `ingest_token` = **el mismo token**.

Local (gitignored): `.env.local` con `WHATSAPP_INGEST_TOKEN`, `WHATSAPP_VENDEDOR_EMAIL`,
`KAPSO_API_KEY`, `KAPSO_API_BASE_URL`. **Nunca comitear valores.**

## Kapso CLI (desde `kapso/`)

```bash
export KAPSO_API_KEY=<key>            # también en .env.local
export KAPSO_API_BASE_URL=https://app.kapso.ai
kapso build && kapso push            # compila y sube el workflow (NO lo activa)
kapso whatsapp conversations list    # observar la prueba
```
**Activar un workflow** (el CLI no activa; API directa):
```bash
curl -s -X PATCH "https://app.kapso.ai/platform/v1/workflows/ed706995-8d2f-4d05-9669-0bc66460d7fa" \
  -H "X-API-Key: $KAPSO_API_KEY" -H "Content-Type: application/json" \
  -d '{"workflow":{"status":"active"}}'
```

## Probar (sandbox) y diagnóstico

- El número es **sandbox**: **solo el dispositivo activado** puede escribirle. Número y código de
  activación (`join <código>`) están en el dashboard: *WhatsApp → Numbers → Sandbox*.
- Mensaje de prueba: *"necesito dos sellos de 7/8 y un capacitor de 40"* → el agente confirma total
  y la cotización queda en *Mis cotizaciones* (cliente "Canal WhatsApp").
- **"typing" sin respuesta:** falta uno de los 2 tokens (webhook → 401), proveedor LLM sin
  configurar/crédito, o `message_delivery_mode`. Revisa los **execution logs** del workflow en Kapso.
- Verificar endpoint en prod: `curl -X POST .../api/whatsapp/pedido -H "Authorization: Bearer <token>" -d '{"items":[{"consulta":"sello 7/8","cantidad":1}]}'`.

## ⚠️ Consideraciones para la DEMO al cliente

- **Solo el teléfono activado chatea con el sandbox.** El que presente debe usar **ese** dispositivo;
  el cliente no podrá escribirle desde su teléfono hasta go-live con número real.
- **Texto y nota de voz funcionan:** el sandbox de Kapso (Workflow agent, sin Hermes) transcribe las
  notas de voz y la transcripción entra por la misma tubería (parser→LLM→catálogo). Buen beat de demo
  —conecta con el dolor original (fotos/audios). Graba una nota de voz corta y clara.
- **Guion sugerido:** (1) el presentador escribe un pedido por WhatsApp → aparece la cotización en
  el panel del vendedor en vivo; (2) muestra "consultar catálogo" (precio de un producto); (3) como
  admin, pide "resumen de la semana" y muestra los KPIs. Cierra conectando con el tablero in-app.
- **Encuadre:** presentarlo como *"mantienen su hábito de WhatsApp, pero ahora estructurado y sin
  redigitar"* — resuelve el dolor original del enunciado (señal en calle + WhatsApp con fotos/audios).
- **Fallback:** si el sandbox falla en vivo, mostrar el flujo por `curl`/Postman al endpoint (mismo
  resultado: cotización creada) o el panel del vendedor con una cotización de "Canal WhatsApp".

## Camino a producción (go-live)

- **Número real** de WhatsApp Business (deja de ser sandbox → cualquiera escribe).
- **Mapeo teléfono → cliente:** hoy va a un cliente genérico; agregar `telefono` a `clientes` y
  resolver el cliente por el número entrante (o que el agente lo pregunte).
- **Audios:** ya funcionan en el sandbox (Kapso transcribe la nota de voz → misma tubería, sin tocar
  el backend). En go-live basta confirmar/ajustar el proveedor de transcripción en Kapso.
- **¿Cotización o pedido?** Se eligió cotización (revisión humana); se puede cablear a pedido directo
  reusando el mismo flujo (outbox/World Office).
- **Catálogo/resumen:** cablear las capacidades 2 y 3 (endpoints + tools + variables Kapso).
