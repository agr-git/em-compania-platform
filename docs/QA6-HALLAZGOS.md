# QA6 — Hallazgos

> Ronda de QA de código (sin ejecutar UI). Ver `QA6-PLAN.md` para el método.
> Severidad: **P0** bloquea grabar · **P1** se ve en cámara · **P2** post-video.

## Estado de salud
- `pnpm typecheck` ✅ limpio
- `pnpm lint` ✅ limpio
- `pnpm test` ✅ 10/10
- git: `main` limpio, 0 PRs pendientes, ramas stale purgadas

## Componentes auditados (verdes)
| Comp | Veredicto | Nota |
|---|---|---|
| C1 Login/guards/RLS | ✅ | RLS en todas las tablas; helpers security-definer con `search_path`; guards por rol con redirect; desactivación bloquea login y recuperación |
| C3 Quote builder | ✅ | Snapshots `codigo_contable`+`descripcion`; descuento cliente; cliente rápido |
| C4 Cotización pública | ✅ | RPC security-definer; valida forma UUID antes de BD; token `gen_random_uuid()` inadivinable |
| C5 Convertir en pedido | ✅ | Idempotencia en 3 capas (pre-check + índice único + 23505); valida stock; `idempotency_key` estable desde cotización |
| C6 Facturar | ✅ | Guard rol; idempotente (ya-facturado→ok); contabilizar→facturar; audit |
| C7 Usuarios | ✅ | createUser con rollback si falla el perfil (sin huérfanos); audit |
| C8 Inventario CSV | ✅ | Header tolerante a orden; validación por fila; upsert; recolecta errores |
| C10 Tablero | ✅ | RPC único security-definer con `es_admin()`; defaults seguros |

## Hallazgos cerrados

### QA6 #1 · Desactivación no aplica a sesiones ya activas — ✅ RESUELTO (P2)
`getCurrentProfile()` (usado por los guards de layout y por `requireRol`) no
verifica `activo`. Un usuario desactivado **mientras tiene sesión abierta** sigue
operando hasta que expire su token. Login y recuperación sí lo bloquean, y RLS
sigue restringiendo lo que puede ver/hacer.
- **Fix aplicado:** el middleware (`src/lib/supabase/middleware.ts`) consulta `profiles.activo`
  para usuarios con sesión; si está desactivado hace `signOut()` + redirect a `/login?inactivo=1`.
  La página de login muestra el aviso. Único chokepoint que corta la sesión viva sin loop.

### QA6 #2 · Admin puede autodesactivarse (lockout) — ✅ RESUELTO (P2)
`setUsuarioActivo` en `src/features/users/actions.ts` impedía el auto-lockout.
- **Fix aplicado:** `if (userId === admin.id && !activo) throw new Error("No puedes desactivar tu propia cuenta.")`.

## Pendiente de auditar (no crítico para el video)
- C2 Catálogo/búsqueda dual (trigram+tsvector) — validado indirectamente por QA1–2
- C9 Clientes (crear/activar)
- C11 Canal WhatsApp (`/api/whatsapp/pedido`)
- C12 Cron digesto semanal
