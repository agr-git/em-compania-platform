# Guion del video — E.M. Compañía · Plataforma de Cotización y Pedidos

> **Directriz del jurado (textual):** *"hágale a las dos, pero cárguela más a lo técnico.
> Muestre el producto funcionando para dar contexto —la experiencia del vendedor y del
> contador— pero donde queremos que se detenga es en cómo lo construyó y sobre todo en
> cómo plantea la conexión con World Office. Ahí no se guarde nada. Lo que no explique o
> no muestre, no lo vamos a poder evaluar."*
>
> **Traducción a estructura:** 3 actos. Acto 1 (producto) = **contexto rápido**, ~30%.
> Actos 2 y 3 (cómo se construyó + World Office) = **el peso**, ~70%. El Acto 3 es el que
> más puntúa: máximo detalle, sin recortar.
>
> **Duración objetivo:** 9–11 min. **Tono:** técnico, seguro, concreto. Colombia.
> **Formato de cada escena:** `[PANTALLA]` lo que se ve · `[VOZ]` lo que se dice · `[NOTA]` producción.

---

## Mapa de tiempos

| Acto | Bloque | Min | Peso |
|---|---|---|---|
| **1** | El dolor + producto funcionando (vendedor + contable) | 0:00–3:00 | Contexto |
| **2** | Cómo lo construí: arquitectura hexagonal, datos, seguridad, realtime | 3:00–5:30 | Alto |
| **3** | **La conexión con World Office (el corazón)** | 5:30–10:00 | **Máximo** |
| — | Cierre | 10:00–10:30 | — |

---

## ACTO 1 · El dolor + el producto funcionando (contexto)

### Escena 1.1 — El problema (0:00–0:35)
- **[PANTALLA]** Sin UI aún: título simple *"E.M. Compañía · 40 años, 3 vendedores en calle"*. Opcional: foto/mock de un chat de WhatsApp con una foto y un audio de pedido.
- **[VOZ]** "E.M. Compañía lleva 40 años vendiendo sellos mecánicos, capacitores y refrigeración con tres vendedores en la calle. Hoy los pedidos entran por WhatsApp —fotos y audios— y alguien los vuelve a digitar a mano antes de facturar en World Office. Ese re-tecleo es lento y se presta a errores. Esta plataforma reemplaza ese flujo: el vendedor cotiza, arma el pedido, y el pedido queda listo para que contabilidad lo convierta en factura en World Office con un clic."
- **[NOTA]** Corto. El objetivo es plantar el "por qué". No entrar en tecnología todavía.

### Escena 1.2 — Experiencia del vendedor (0:35–1:50)
- **[PANTALLA]** Login como `vendedor@emcompania.test` → cae en `/catalogo`. Recorrido:
  1. Buscar por **descripción** ("sello") y luego por **código contable** — mostrar que ambos funcionan.
  2. Un producto **agotado** que no deja cotizar (indicador de inventario en vivo).
  3. Agregar 2–3 productos al carrito con el **stepper de cantidad** inline.
  4. Aplicar el **descuento del cliente** (o crear un cliente rápido desde el mismo formulario).
  5. Guardar la cotización → botón **Compartir por WhatsApp** → abrir el **enlace público** `/c/<token>` en otra pestaña (vista branded, sin login, imprimible).
  6. Volver y **Convertir en pedido**.
- **[VOZ]** "El vendedor busca como piensa el cliente: por descripción o por el código contable de siempre. El inventario es en vivo, así que lo agotado no se puede cotizar y no promete lo que no hay. Arma el carrito, aplica el descuento del cliente, y puede compartir la cotización por WhatsApp con un enlace público con la marca de E.M. —sin que el cliente tenga que entrar a nada. Cuando el cliente confirma, un clic convierte la cotización en pedido."
- **[NOTA]** Este es el 60% del tiempo de cámara del producto. Fluido, sin explicar el backend aún —eso es el Acto 2/3.

### Escena 1.3 — Experiencia del contador (1:50–2:45)
- **[PANTALLA]** Segunda ventana/sesión ya abierta como `contable@emcompania.test` en `/contable`. Al convertir el pedido en la escena anterior:
  1. La **campana** se enciende con badge + toast, **sin refrescar** (Realtime).
  2. El pedido nuevo aparece arriba en la lista. Mostrar **filtro por vendedor** y el **toggle Tabla/Kanban**.
  3. Abrir el detalle → botón **Convertir en factura** → banner *"Factura generada exitosamente"* con el CUFE simulado.
- **[VOZ]** "Del otro lado, contabilidad ve el pedido aparecer en tiempo real —sin recargar, sin que nadie le avise por WhatsApp. Filtra por vendedor, y con un clic contabiliza y factura. En el concurso esto corre simulado; en producción, ese mismo clic dispara la facturación electrónica real en World Office. Ya volveremos a eso en detalle."
- **[NOTA]** Split-screen (vendedor izquierda, contable derecha) para que se vea la campana encenderse **en el momento** en que el vendedor confirma. Es el "wow" del realtime. Vale oro grabarlo en una sola toma.

### Escena 1.4 — Puente al admin y a lo técnico (2:45–3:00)
- **[PANTALLA]** Flash rápido del panel admin (`/admin`): alta de usuario, carga de inventario por CSV, y el **tablero** con los 6 KPIs.
- **[VOZ]** "El administrador controla todo sin depender de un técnico: crea vendedores y contables, sube el catálogo por CSV y ve el negocio en un tablero. Pero lo interesante no es solo que funcione —es *cómo* está construido para que ese último 10% con World Office se conecte sin reescribir nada. Vamos allá."
- **[NOTA]** Transición dura hacia el Acto 2. Aquí baja el "modo demo" y sube el "modo ingeniería".

---

## ACTO 2 · Cómo lo construí (arquitectura)

> A partir de aquí: pantalla dividida entre **código real del repo** y **diagramas**. Se
> narra sobre el código, no sobre slides genéricos.

### Escena 2.1 — La decisión de arquitectura: Hexagonal (3:00–4:00)
- **[PANTALLA]** El diagrama de `docs/ARCHITECTURE.md` (features → ports → adapters). Al lado, `src/core/ports/world-office.port.ts` abierto.
- **[VOZ]** "La regla de oro del proyecto: la lógica de negocio no conoce el mundo exterior. No sabe que existe World Office ni Gmail. Habla con **puertos** —interfaces— y en el arranque se le inyecta un **adapter** concreto según el entorno. En el concurso corre el `WorldOfficeMockAdapter`; en producción, el `WorldOfficeApiAdapter`. Ambos implementan exactamente el mismo contrato, `WorldOfficePort`. ¿Por qué importa esto? Porque **pasar de simulación a producción es cambiar una variable de entorno** —`WORLD_OFFICE_ADAPTER=mock` a `real`— sin tocar una sola línea de dominio. Ese es el corazón de por qué puedo entregar el 90% hoy y que el 10% encaje sin fricción."
- **[NOTA]** Mostrar en `.env.example` la línea `WORLD_OFFICE_ADAPTER=mock` y, en `src/lib/container.ts`, el composition root que inyecta el adapter. Es la prueba visual del argumento.

### Escena 2.2 — Datos, autenticación y seguridad (4:00–4:50)
- **[PANTALLA]** `supabase/migrations/…_rls_policies.sql`. Resaltar 2–3 políticas: `cotizaciones_vendedor` (el vendedor solo ve lo suyo), `pedidos_select` (contable/admin ven todo), y los helpers `current_rol()` / `es_admin()` con `security definer` + `search_path`.
- **[VOZ]** "Los datos, la autenticación y el realtime son Supabase —Postgres con Row Level Security. La seguridad no vive en la interfaz: vive en la base de datos. Cada tabla de negocio tiene RLS: el vendedor solo ve sus cotizaciones, el contable ve todos los pedidos, el administrador ve todo. Y no confío solo en RLS: cada server action revalida el rol en el servidor con `requireRol`. Los helpers de rol son `security definer` con `search_path` fijo, que es la forma correcta de evitar recursión de políticas e inyección por search_path. Un usuario autenticado no puede entrar a un panel que no es suyo ni por navegación directa —lo bloquean los guards de layout y el middleware."
- **[NOTA]** Aquí es válido mencionar que hsubo el listón en QA: la desactivación de un usuario ahora corta la sesión viva desde el middleware, y un admin no puede auto-bloquearse. Demuestra rigor.

### Escena 2.3 — Realtime, notificaciones y dominio testeado (4:50–5:30)
- **[PANTALLA]** `src/features/orders/components/notificaciones-bell.tsx` (suscripción Realtime) y, en paralelo, la terminal con `pnpm test` → **10/10 verdes**. Mostrar `src/core/domain/` con `idempotency.ts`, `wo-retry.ts`, `cotizacion.ts` y sus `.test.ts`.
- **[VOZ]** "El panel del contable usa Supabase Realtime: cuando se crea un pedido, la campana se enciende sola. Las notificaciones por correo están detrás de un `NotificationPort` —mock en el concurso, Gmail en producción, mismo patrón puerto/adapter. Y la lógica que de verdad no puede fallar —cómo se arma la idempotencia, cómo se clasifica un error de World Office como reintentable o permanente, cómo se calcula una cotización— es **dominio puro, sin dependencias externas, y está cubierto por tests**. Diez pruebas, todas verdes. Eso me deja refactorizar con red."
- **[NOTA]** Transición: "Y toda esta arquitectura existe por una sola razón: conectar limpio con World Office. Ese es el criterio que más pesa, así que ahí me voy a detener de verdad."

---

## ACTO 3 · La conexión con World Office (el corazón — no te saltes nada)

> **REGLA DE ORO DE ESTE ACTO:** lo que no se muestre, no se evalúa. Enseñar el documento
> `docs/WORLD-OFFICE-INTEGRATION.md` en pantalla mientras se narra. Cada afirmación técnica
> está anclada a una fuente real (Swagger oficial, glosario de errores, ejemplos de
> Implementaciones). Decirlo explícitamente: **no estamos adivinando.**

### Escena 3.1 — El reto real y cómo lo encaramos (5:30–6:10)
- **[PANTALLA]** Encabezado de `WORLD-OFFICE-INTEGRATION.md`.
- **[VOZ]** "World Office Cloud es el ERP de E.M., plan Enterprise. Expone una API REST sobre HTTPS, JSON, con token JWT. El reto del concurso no es entregarla ejecutándose —World Office no da ambiente de pruebas público y no se toca la cuenta real— sino **demostrar que entendemos la API y tenemos un plan profundo y viable**. Así que investigué a fondo: el portal oficial de desarrolladores, su Swagger UI con el OpenAPI 3.0, y la página de Implementaciones con ejemplos reales. De ahí salen la autenticación, los endpoints, el formato del payload y el catálogo de errores que voy a mostrar. Todo lo que sigue está anclado a fuentes verificadas."

### Escena 3.2 — Autenticación: el token manager (6:10–6:45)
- **[PANTALLA]** Sección §2.1 del doc. Diagrama simple del ciclo del token.
- **[VOZ]** "Autenticación: se genera un token JWT con `POST gestionarTokenAPILicencia`. Tiene **vigencia de 12 horas**, se manda en cada petición con el header `Authorization: WO <token>` —con el prefijo `WO` y un espacio, un detalle fácil de pasar por alto. Solo hay **un token activo por cuenta**: no hay endpoint de refresh, el modelo es regenerar. Por eso el diseño incluye un **token manager** que cachea el JWT, lo renueva de forma proactiva alrededor de la hora 11 —antes de que expire— con un lock para que dos procesos no lo regeneren a la vez, y reintenta una vez ante un 401."
- **[NOTA]** Enfatizar el detalle `WO ` + espacio y el "un solo token activo": demuestra que se leyó la doc de verdad, no por encima.

### Escena 3.3 — El modelo de datos y el payload real (6:45–7:45)
- **[PANTALLA]** §2.6 del doc: el JSON real de `crearDocumentoVenta`. Resaltar las rarezas.
- **[VOZ]** "Este es el payload **real** de crear un documento de venta, sacado de la doc oficial. Y tiene particularidades que hay que respetar al pie de la letra: el array de líneas se llama literalmente `reglones` —con la errata incluida, sin la primera *n*. Las cantidades y los valores van como **strings**, no como números. El cliente es `idTerceroExterno` y el vendedor responsable es `idTerceroInterno` —dos terceros distintos. Las fechas en formato `yyyy-MM-dd`. **La decisión de diseño clave:** mi `WorldOfficePort` usa nombres limpios de dominio —`renglones`, `inventarioId`, `terceroId`. Todo el mapeo a esas rarezas de la API real —`reglones`, los números como string, los dos terceros— vive **únicamente dentro del `WorldOfficeApiAdapter`**. El dominio nunca se ensucia con eso. Esa es, en concreto, la ventaja del patrón puerto/adapter que mostré en el Acto 2."
- **[NOTA]** Poner lado a lado: el `RenglonWO` limpio del puerto (`src/core/ports/world-office.port.ts`) vs. el `reglones` sucio de la API. La comparación visual vende sola.

### Escena 3.4 — Endpoints y el flujo end-to-end (7:45–8:30)
- **[PANTALLA]** §2.5 (tabla de endpoints) y §4 (diagrama end-to-end vendedor → plataforma → World Office).
- **[VOZ]** "Estos son los endpoints reales bajo `api.worldoffice.cloud/api/v1`: crear documento de venta, contabilizar, facturar electrónicamente, consultar CUFE, listar inventarios, existencias por bodega, listar terceros. El flujo completo: el vendedor confirma el pedido, la plataforma valida, escribe el pedido local, lo **encola en un outbox**, y un worker lo envía a World Office con `crearDocumentoVenta`. Cuando vuelve el `wo_order_id`, se guarda y se notifica al contable. Del lado de facturación hay un **orden obligatorio**: primero **contabilizar**, luego **facturar electrónicamente**. La API rechaza facturar un documento no contabilizado con el error `DOCUMENTO_NO_CONTABILIZADO` —lo sé porque está en el glosario, así que el flujo lo respeta por diseño."

### Escena 3.5 — Idempotencia: nunca duplicar un pedido (8:30–9:05)
- **[PANTALLA]** §5 del doc + `src/core/domain/idempotency.ts` y su test.
- **[VOZ]** "El riesgo más caro de una integración así es **duplicar un pedido en la contabilidad real** por un reintento o un timeout. La API impone unicidad sobre la combinación `numero + prefijo + idEmpresa + documentoTipo` —si repites, responde `DUPLICATE_KEY`. En vez de pelear con eso, lo **aprovecho como llave de idempotencia**: construyo esa misma llave al crear el pedido, la guardo en el outbox con restricción única, y si un reintento recibe `DUPLICATE_KEY`, lo trato como **éxito** —el pedido ya existe— y recupero su ID consultando el documento. Resultado: ante cortes de red o reintentos del worker, **nunca se crea un pedido doble**. Y esta lógica es dominio puro, testeado."
- **[NOTA]** Mostrar el test de idempotencia pasando. "La misma cotización, reintentada, produce la misma llave" —es la garantía en una línea.

### Escena 3.6 — Confiabilidad: outbox, reintentos y clasificación de errores (9:05–9:45)
- **[PANTALLA]** §6 del doc + `src/features/orders/wo-worker.ts` + `src/core/domain/wo-retry.ts` (clasificación) + `docs/adr/0004-outbox-worker-asincrono.md`.
- **[VOZ]** "Confiabilidad. El pedido se persiste en el `wo_outbox` **antes** de tocar World Office, así que si World Office está caído, el pedido no se pierde: queda su payload y se reintenta. El envío está centralizado en **un único worker** que comparten el intento inmediato, el reintento manual y —al cablearse— el cron; esa decisión está documentada en el ADR-0004. Los reintentos usan backoff exponencial con jitter. Y lo más importante: **clasifico los errores**. Un `TERCERO_ERRADO` o un `INVENTARIO_NO_ENCONTRADO` son errores de datos —no se reintentan, van a una bandeja de corrección del administrador. Un 500 o un timeout son transitorios —esos sí se reintentan. Esa clasificación, reintentable contra permanente contra idempotente, es dominio puro y está cubierta por tests. Cada validación previa que hago corresponde a un error real del glosario de World Office que así evito antes de enviar."
- **[NOTA]** Mostrar la tabla del glosario de errores (§2.4) por 2–3 segundos: es densa y transmite "esto está estudiado a fondo".

### Escena 3.7 — El runbook del 10% (9:45–10:00)
- **[PANTALLA]** §8 del doc (runbook de go-live) + §9 (riesgos y mitigaciones).
- **[VOZ]** "Y para que no quede ninguna duda de qué falta, documenté el **runbook exacto del 10%** que ejecuta el ganador: conseguir el token y el `idEmpresa` de E.M., mapear los catálogos de referencia y los IDs reales de clientes y productos, activar `WORLD_OFFICE_ADAPTER=real` —sin tocar dominio— y hacer una prueba controlada con un pedido de bajo monto. Incluso dejé listados los puntos a confirmar en go-live que no son verificables públicamente, porque el OpenAPI crudo está protegido. Cada uno de esos puntos ya está aislado detrás del puerto: se ajusta el adapter cuando se confirmen, y nada más."

---

## Cierre (10:00–10:30)
- **[PANTALLA]** Volver al diagrama hexagonal con el rótulo `WORLD_OFFICE_ADAPTER=mock → real`. Cierre con el logo de E.M.
- **[VOZ]** "En resumen: entregué una plataforma que ya reemplaza el flujo por WhatsApp —el vendedor cotiza y comparte, el contador ve y factura en tiempo real. Debajo, una arquitectura hexagonal con seguridad en la base de datos, realtime, y dominio testeado. Y sobre todo, un plan de conexión con World Office anclado a su API real: autenticación, endpoints, el payload con sus rarezas, idempotencia sobre su llave natural, y confiabilidad con outbox y reintentos. El 90% está construido y probado; el 10% es cambiar una variable de entorno y seguir un runbook. Gracias."

---

## Checklist de producción

**Antes de grabar:**
- [ ] Entorno con datos seed cargado (usuarios de los 3 roles, catálogo, algunas cotizaciones/pedidos de ejemplo).
- [ ] Dos sesiones/ventanas listas (vendedor + contable) para el split-screen del realtime (Escena 1.3).
- [ ] `pnpm test` grabable en verde (10/10) para la Escena 2.3.
- [ ] `docs/WORLD-OFFICE-INTEGRATION.md` abierto y navegable por secciones (§2.1, §2.4, §2.5, §2.6, §4, §5, §6, §8).
- [ ] `src/core/ports/world-office.port.ts`, `src/core/domain/idempotency.ts`, `wo-retry.ts`, `wo-worker.ts`, `container.ts` abiertos en pestañas.

**"No te saltes esto" (lo que más puntúa — Acto 3):**
- [ ] El argumento `mock ↔ real = 1 variable de entorno` dicho al menos 2 veces (Acto 2 y cierre).
- [ ] Las rarezas del payload real (`reglones`, strings, dos terceros) mostradas en pantalla.
- [ ] Idempotencia sobre `numero+prefijo+idEmpresa+documentoTipo` explicada con el test pasando.
- [ ] Clasificación de errores (reintentable/permanente/idempotente) con la tabla del glosario a la vista.
- [ ] El orden contabilizar → facturar justificado por el error `DOCUMENTO_NO_CONTABILIZADO`.
- [ ] Decir explícitamente "no estamos adivinando: esto viene del Swagger y del glosario oficiales".

**Ritmo:** Acto 1 ágil (es contexto). En Actos 2–3, bajar el ritmo y dejar respirar cada
punto técnico —el jurado dijo que el detalle es lo que puntúa.
