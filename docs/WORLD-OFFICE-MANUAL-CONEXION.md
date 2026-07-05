# Manual de Conexión con World Office — paso a paso del go-live

> **Qué es este doc:** la guía operativa para ejecutar la conexión real con World Office
> Cloud (el "10% final"). Aquí está el **cómo, en orden y con comandos**. El contrato, los
> endpoints confirmados, el catálogo de errores y el porqué de cada decisión viven en
> **`WORLD-OFFICE-INTEGRATION.md`** (fuente de verdad; este manual la referencia, no la
> duplica). El diseño del worker/outbox está en **ADR-0004**.

**Idea central:** la app ya habla con la interfaz `WorldOfficePort`
(`src/core/ports/world-office.port.ts`) y hoy responde un mock. Conectar de verdad es
escribir **un solo archivo** (`WorldOfficeApiAdapter`), mapear IDs reales y cambiar una
variable de entorno. **El dominio no se toca.**

---

## 0. Prerrequisitos (pedir a E.M. antes de empezar)

- [ ] Licencia **World Office Cloud Enterprise** activa (la API solo existe en Enterprise).
- [ ] El **correo registrado** de la licencia (`correo_electronico_registrado`).
- [ ] Acceso de un usuario a la UI de WO: *Configuración → Configuración General → API*.
- [ ] El **`idEmpresa`** de E.M. en WO.
- [ ] Confirmar que la migración del catálogo de WO escritorio → nube ya corrió (el equipo
      de World Office la hace en ~1 día; genera los `idInventario` reales).

## 1. Obtener y probar el token (JWT, 12 horas)

1. Generarlo desde la UI (*Configuración → API*) o vía `POST gestionarTokenAPILicencia`
   (ver §2.1 del doc de integración; el host exacto del servicio de token se confirma con
   soporte — está tras login).
2. Probarlo contra un endpoint de solo lectura:

```bash
curl -s -X POST "https://api.worldoffice.cloud/api/v1/documentosTipos/listarTipoDocumento" \
  -H "Authorization: WO <TOKEN>" -H "Content-Type: application/json" \
  -d '{"columnaOrdenar":"id","pagina":0,"registrosPorPagina":50,"orden":"ASC","filtros":[],"canal":0}'
```

> Ojo a las tres trampas clásicas: el prefijo del header es **`WO `** (con espacio, no
> `Bearer`); los `listar*` son **POST** con body de paginación (`pagina` **0-based**); y el
> token dura **12 h** — el adapter lo renueva solo (ver §4), no lo pegues fijo en ningún lado.

## 2. Resolver los catálogos de referencia (una vez, y cachear)

Con el mismo patrón del curl anterior, listar y **anotar los IDs reales** que WO exige en
cada documento (si un ID no existe en WO, la creación falla con un error de su glosario):

| Qué | Endpoint (`POST /api/v1/...`) | Dónde queda |
|---|---|---|
| Tipos de documento (¿cuál es "pedido"? ¿`FV`?) | `documentosTipos/listarTipoDocumento` | Config (env/`wo_config`) |
| Prefijos | `documentosTipos/listarPrefijoDocumento` | Config |
| Bodegas | `bodegas/listarBodega` | Config |
| Formas de pago | `formasDePago/listarFormaPagoDocumento` | Config |
| Monedas (COP) | `monedas/listarMonedas` | Config |
| Centros de costo | `centrosDeCosto/listarCentroCosto` | Config |
| Unidades de medida | `unidadesDeMedida/listarUnidadMedida` | `productos.unidad` |

## 3. Mapear clientes y productos (los dos mapeos que faltan)

La BD ya tiene las columnas; hay que llenarlas con los IDs reales de WO:

- **Clientes → terceros:** por NIT con `GET /api/v1/terceros/identificacion/{nit}` →
  guardar en `clientes.wo_tercero_id`. Regla de la app: el vendedor solo puede pedir para
  clientes **ya mapeados** (así nunca vemos `TERCERO_ERRADO`).
- **Productos → inventarios:** por código contable con
  `GET /api/v1/inventarios/consultaCodigo/{codigo}` → guardar en
  `productos.wo_inventario_id`. Verificar cobertura al terminar:

```sql
select count(*) filter (where wo_inventario_id is null) as sin_mapear from productos where activo;
```

## 4. Escribir el `WorldOfficeApiAdapter`

Crear `src/core/adapters/world-office.api.ts` implementando `WorldOfficePort` (misma
interfaz que ya cumple el mock). Las particularidades del payload real que el adapter debe
absorber —y que el dominio **no debe conocer**— están confirmadas en §2.6 del doc de
integración:

| El puerto dice (dominio limpio) | La API real espera |
|---|---|
| `renglones` | **`reglones`** (sic, sin la primera n) |
| `cantidad: number`, `precioUnitario: number` | **strings**: `"cantidad": "2"` |
| `terceroId` (cliente) | `idTerceroExterno` (y `idTerceroInterno` = vendedor) |
| `inventarioId` | `idInventario` |
| fecha | `yyyy-MM-dd` |

Dentro del adapter viven también:

- **Token manager:** cachea el JWT, lo renueva a las ~11 h
  (`WORLD_OFFICE_TOKEN_REFRESH_MARGIN_MIN`), con lock anti-renovación-concurrente; ante un
  `401`, renueva y reintenta **una** vez.
- **`DUPLICATE_KEY` = éxito idempotente:** si WO lo responde, el pedido YA existe;
  recuperar el documento (`GET /documentos/getDocumentoId/{id}`) y devolver
  `{ idempotente: true }` — jamás tratarlo como error. El worker y la clasificación de
  errores (`src/core/domain/wo-retry.ts`) ya saben qué hacer con cada código del glosario.
- **Logging estructurado** con `idempotency_key` y el campo `moreInfo` de las respuestas.

Cablearlo en el composition root (`src/lib/container.ts`): reemplazar el `throw` de la rama
`"real"` por `new WorldOfficeApiAdapter(...)`. **Ese es el único archivo de la app que se
toca además del adapter.**

## 5. Variables de entorno y switch

En el entorno de producción (Vercel u otro, ver `DESPLIEGUE-OPCIONES.md`):

```
WORLD_OFFICE_ADAPTER=real
WORLD_OFFICE_BASE_URL=https://api.worldoffice.cloud
WORLD_OFFICE_LICENSE_EMAIL=<correo registrado>
WORLD_OFFICE_ID_EMPRESA=<id real>
WORLD_OFFICE_TOKEN_REFRESH_MARGIN_MIN=60
```

Además, en `src/features/orders/actions.ts`, los valores de demo (`"COP"`, `"CONTADO"`,
`"PRINCIPAL"`, `"UND"` y `codigo_contable_snap` como inventario) pasan a leerse de la
config del §2 y de `wo_inventario_id` / `wo_tercero_id` del §3 (los `// en prod:` ya lo
señalan en el código).

## 6. Prueba controlada (el primer pedido real)

1. En horario coordinado con contabilidad, crear **un pedido real de bajo monto** desde la
   plataforma.
2. Verificar en WO que el documento entró (número y renglones correctos, código contable
   intacto).
3. **Probar la idempotencia a propósito:** reenviar el mismo pedido (botón de reintento).
   Debe volver `DUPLICATE_KEY` → éxito idempotente, **sin** documento duplicado en WO.
4. Contabilizar → facturar electrónicamente desde el panel contable (en ese orden; WO
   rechaza facturar sin contabilizar) y validar el CUFE.
5. Confirmar los **pendientes de go-live** listados en §8 del doc de integración (formato
   exacto de la respuesta de `crearDocumentoVenta`, respuesta de FE, rate limit real) y
   ajustar el adapter si algo difiere — nada de eso toca el dominio.

## 7. Operación posterior

- **Primeras 48 h:** vigilar `wo_outbox` (estado `failed` + `last_error`); los errores
  `[permanente]` son datos por corregir (mapeos), los `[reintentable]` se despachan con el
  botón de reintento (o el cron, cuando se cablee — ADR-0004).
- Ante cualquier código de error de WO: buscarlo en la tabla del **§2.4** del doc de
  integración; ahí está qué validar y si se reintenta.
- El token **no** se comparte ni se versiona: vive solo en variables de entorno del
  servidor.

## Checklist final

- [ ] Token probado con un `listar*` (header `WO `).
- [ ] Catálogos de referencia resueltos y en config.
- [ ] `clientes.wo_tercero_id` y `productos.wo_inventario_id` mapeados (0 sin mapear).
- [ ] `WorldOfficeApiAdapter` implementado + cableado en `container.ts`.
- [ ] Envs de producción cargadas; `WORLD_OFFICE_ADAPTER=real`.
- [ ] Pedido real de prueba dentro de WO; reintento devuelve idempotente (sin duplicado).
- [ ] Contabilizar → facturar probado con CUFE.
- [ ] Outbox monitoreado 48 h.
