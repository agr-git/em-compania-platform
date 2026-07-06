# QA6 — Plan de recorrido completo por rol + puente al video

> Ronda de QA nº6. Mismo flujo que QA1–QA5: recorrer el producto **por rol y por
> componente**, hallar bugs + fricción UX, cerrarlos como fixes numerados
> `QA6 #<n>`. Esta ronda es **QA de código** (lectura de server actions, queries,
> RLS, componentes) mapeada contra requisitos y valor — sin ejecutar la UI.
> Objetivo doble: (1) dejar el producto defendible para grabar, (2) producir el
> guion del video (híbrido negocio→técnico, infra a nivel diagrama).

**Credenciales demo** (de `SESSION-RESUMEN.md`): `vendedor@` / `contable@` /
`admin@emcompania.test`, todas `Demo1234!`. QA temp vendedor
`qa.claude@emcompania.test` / `QaClaude2026!`. Inactivo: `juan@emcompania.test`.

---

## 0. Cómo se ejecuta cada hallazgo (mismo protocolo QA1–5)

Por cada componente se corre este ciclo:

1. **Leer** el server action / query / RLS / componente contra su requisito (F1–F7).
2. **Clasificar** hallazgo: `BUG` (rompe requisito) · `UX` (fricción) · `RIESGO`
   (seguridad/datos) · `PULIDO` (cosmético para cámara).
3. **Verificar** con `pnpm typecheck && pnpm lint && pnpm test` tras cada fix.
4. **Cerrar** como `QA6 #<n>` con el formato de commit de rondas previas.

Severidad: **P0** bloquea grabación · **P1** se ve en cámara · **P2** post-video.

---

## 1. Matriz componente × requisito × valor al cliente

| # | Componente | Rol | Requisito (ROADMAP) | Valor al cliente | Qué se audita |
|---|---|---|---|---|---|
| C1 | Login + recuperar/restablecer | Todos | F1 Auth + 3 roles | Acceso cerrado, sin técnico | Redirect por rol, guard de layouts, reset por correo, RLS |
| C2 | Catálogo + búsqueda dual | Vendedor | F2 Búsqueda desc **o** código | Encuentra producto como lo pide el cliente | Trigram+tsvector, agotado no cotizable, paginación, más vendidos |
| C3 | Quote builder (carrito) | Vendedor | F3 Cotización + descuento + snapshots | Cotiza en calle en segundos | Cantidad inline, descuento cliente, snapshots `codigo_contable`+`descripcion`, cliente rápido |
| C4 | Compartir cotización `/c/[token]` | Vendedor→Cliente | Feature dif. A | Cliente ve cotización branded sin login | RPC `cotizacion_publica` security definer, ruta pública, imprimir/PDF |
| C5 | Convertir en pedido → WO outbox | Vendedor | F4 Pedido + idempotency | Pedido listo para facturar, sin redigitar | `idempotency_key` desde `cot.id`, unique index, validación stock, outbox worker (ADR-0004) |
| C6 | Panel contable + realtime | Contable | F5 Pedidos en vivo + notif | Ve pedidos al instante, factura en 1 clic | Realtime, filtro por vendedor, campana, `facturarPedido` con rol, feedback al facturar, Kanban |
| C7 | Panel admin: usuarios | Admin | F6 CRUD usuarios | Control total sin depender de técnico | Crear/eliminar vendedor/contable, activar/desactivar, ver todo |
| C8 | Admin: inventario (CSV) | Admin | F2/F6 | Sube catálogo sin ayuda técnica | Carga CSV, plantilla, validación |
| C9 | Admin: clientes | Admin | F6 | Gestiona clientes y descuentos | Crear/activar, descuento por cliente |
| C10 | Admin: tablero analítico | Admin | Feature dif. C | Ve el negocio de un vistazo | RPC `metricas_tablero` con `es_admin()`, 6 KPIs |
| C11 | Canal WhatsApp (Kapso) | Vendedor | Futuro / dif. | Absorbe el hábito actual (WhatsApp) | Ingest token, `/api/whatsapp/pedido`, mapea a cotización |
| C12 | Cron digesto semanal | Contable/Admin | Feature dif. | Métricas sin pedirlas | `/api/cron/weekly-digest`, notificación mock |

---

## 2. Recorrido de usuario por rol (checklist de QA)

### 2.1 Vendedor — "cotizo en la calle y lo mando a facturar"
Ruta feliz: `login → /catalogo → busca por código o descripción → agrega al carrito
con cantidad → aplica descuento del cliente (o crea cliente rápido) → guarda
cotización → comparte por WhatsApp/enlace → convierte en pedido`.

- [ ] C1 Login redirige a `/catalogo`; navegar directo a `/contable` o `/admin` → redirect.
- [ ] C2 Búsqueda parcial ("sell" → sellos), por código exacto, agotado **no** cotizable.
- [ ] C2 Paginación no tapada por la barra de carrito; "más vendidos" carga.
- [ ] C3 Stepper −/+/input; cantidad 0 elimina; total de unidades correcto.
- [ ] C3 Descuento del cliente se aplica a todas las líneas; "+ Nuevo cliente" funciona.
- [ ] C3 Snapshots congelan `codigo_contable` + `descripcion` al guardar.
- [ ] C4 Enlace `/c/[token]` abre sin login, branded, imprimible; token no adivinable.
- [ ] C5 "Convertir en pedido" idempotente (doble clic ≠ 2 pedidos); valida stock.
- [ ] C5 `idempotency_key` deriva de `cot.id`, no del pedido nuevo.
- [ ] Listas "mis cotizaciones" / "mis pedidos" solo muestran lo propio (RLS).

### 2.2 Contable — "veo el pedido al instante y lo facturo"
Ruta feliz: `login → /contable → pedido nuevo aparece en vivo → filtra por
vendedor → abre detalle → convierte en factura → confirmación`.

- [ ] C6 Realtime enciende campana + toast al crearse un pedido (sin refrescar).
- [ ] C6 Filtro por vendedor, recientes primero; toggle Tabla/Kanban por URL param.
- [ ] C6 `/contable/pedidos/[id]` abre sin ser expulsado por guard vendedor.
- [ ] C6 `facturarPedido` exige rol contable/admin; retorna `{ok, cufe, error}`.
- [ ] C6 Banner "Factura generada" no lo borra el auto-refresh de realtime.
- [ ] Campana dropdown responsive full-width en mobile; links a `/contable/`.

### 2.3 Administrador — "controlo todo sin depender de un técnico"
Ruta feliz: `login → /admin → crea vendedor/contable → sube inventario CSV →
gestiona clientes → revisa tablero`.

- [ ] C7 Crear/eliminar usuario; desactivar bloquea login (probar `juan@`).
- [ ] C7 Admin ve lo creado por cada usuario; no puede autodegradarse a inconsistencia.
- [ ] C8 Carga CSV con plantilla; filas inválidas reportadas, no rompen la carga.
- [ ] C9 Crear/activar cliente con descuento; se refleja en quote builder.
- [ ] C10 Tablero: 6 KPIs cuadran; RPC valida `es_admin()`; gráficos cargan sin datos vacíos.

### 2.4 Público / Cliente final (sin login)
- [ ] C4 `/c/[token]` válido muestra cotización; token inválido/expirado → 404 limpio, sin filtrar datos.

### 2.5 Canal WhatsApp (si entra en el video)
- [ ] C11 `POST /api/whatsapp/pedido` exige `WHATSAPP_INGEST_TOKEN`; mapea a `WHATSAPP_VENDEDOR_EMAIL`.

---

## 3. Foco de seguridad transversal (RIESGO)

Barrido explícito, porque es lo que un jurado técnico atacaría primero:

- **RLS por rol** en cada tabla: vendedor solo ve lo suyo; contable ve todo; admin total.
- **RPCs security definer** (`cotizacion_publica`, `metricas_tablero`) validan rol/entrada.
- **Guards de layout** en `(vendedor)`/`(contable)`/`(admin)` con `redirect(rutaPorRol)`.
- **Server actions** revalidan rol server-side (no confiar en la UI).
- **`SUPABASE_SERVICE_ROLE_KEY`** nunca llega al cliente; secretos solo server.

---

## 4. Evaluación de infraestructura (nivel diagrama para el video)

Se muestra el **relato**, no consolas. Puntos a verificar y a narrar:

| Capa | Qué mostrar | Prueba de que está bien resuelto |
|---|---|---|
| **Hexagonal** | Diagrama `features → ports → adapters` | `WORLD_OFFICE_ADAPTER=mock\|real` = **1 env var**, dominio intacto |
| **World Office** | `WorldOfficePort` + `WorldOfficeMockAdapter` | Mock respeta el mismo contrato; `WorldOfficeApiAdapter` es el 10% del ganador |
| **Datos/Auth** | Supabase Postgres + RLS + Realtime | RLS por rol, RPCs security definer, realtime en panel contable |
| **Resiliencia WO** | Outbox worker (ADR-0004) + `idempotency_key` | Reintentos seguros, sin pedidos duplicados; llave natural de WO |
| **Notificaciones** | `NotificationPort` (mock↔Gmail) | Mismo seam: mock en concurso, Gmail en prod sin tocar dominio |
| **Despliegue** | Vercel + Supabase Cloud (`DESPLIEGUE-OPCIONES.md`) | 3 rutas comparadas: Vercel / VPS Hostinger / servidor del cliente |

**Chequeo de salud de infra antes de grabar:** `pnpm build` limpio · `pnpm typecheck`
· `pnpm lint` · `pnpm test` verde · migraciones aplicadas · `vercel.json` presente.

---

## 5. Puente al guion del video (híbrido negocio → técnico)

Estructura sugerida (~4–6 min). Cada bloque se apoya en un componente ya QA-ado:

1. **El dolor (0:00–0:40)** — hoy: pedidos por WhatsApp con fotos/audios, redigitados a
   mano antes de facturar. *(narrativa, sin pantalla)*
2. **Valor en vivo — Vendedor (0:40–2:00)** — C2 búsqueda dual → C3 cotiza con descuento
   → C4 comparte enlace branded → C5 convierte en pedido. "De la calle a la factura."
3. **Valor en vivo — Contable (2:00–2:45)** — C6 el pedido aparece **solo** (realtime) →
   factura en 1 clic. "Contabilidad no redigita nada."
4. **Valor en vivo — Admin (2:45–3:30)** — C7 alta de usuario + C8 inventario + C10
   tablero. "Control total sin depender de un técnico."
5. **La solución técnica (3:30–5:00)** — diagrama hexagonal → el argumento estrella:
   **mock↔real = 1 variable de entorno** → plan World Office (idempotency, snapshots,
   outbox, token manager 12h). "El 90% entregado encaja con el 10% final sin tocar el dominio."
6. **Cierre (5:00–5:30)** — futuro que ya encaja: PWA offline, captura por voz/foto (B1/B2).

> El guion detallado (línea a línea, con lo que se ve en pantalla y lo que se dice) se
> escribe cuando el QA6 cierre los P0/P1, para no guionizar sobre bugs.

---

## 6. Orden de ejecución de QA6

1. **Barrido de seguridad (§3)** — P0 primero; nada se graba con un RLS abierto.
2. **Recorrido vendedor (§2.1)** — es el 60% del tiempo en cámara.
3. **Recorrido contable (§2.2)** — el "wow" del realtime.
4. **Recorrido admin (§2.3)** — control.
5. **Público + WhatsApp (§2.4–2.5)**.
6. **Salud de infra (§4)** — build/type/lint/test verdes.
7. **Congelar findings → fixes `QA6 #<n>` → guion detallado.**
