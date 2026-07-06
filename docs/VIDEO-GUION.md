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
> **Duración:** techo de YouTube **20 min** (regla del concurso). Objetivo 12–15 min —
> hay holgura para profundizar en lo técnico, y eso es exactamente lo que puntúa. No
> rellenar: cada minuto extra debe ser detalle técnico real, no producto bonito repetido.
> **Tono:** técnico, seguro, concreto. Colombia.
> **Formato de cada escena:** `[PANTALLA]` lo que se ve · `[VOZ]` lo que se dice · `[NOTA]` producción.
>
> **Sobre construir con IA (feedback del jurado, textual):** *"Si lo construyeron con IA,
> perfecto, cuéntenlo con toda confianza. Lo que califica no es la herramienta, es que
> ustedes entiendan y sepan explicar su propia solución. Así le haya tocado preguntarle a
> la misma herramienta cómo funciona, perfecto, pero entiéndalo y explíquenoslo usted."*
> → **Regla del guion:** decir sin rodeos que se construyó con Claude Code y qué se usó,
> pero **cada afirmación técnica va narrada en primera persona explicando el porqué y el
> cómo por dentro** —no "Claude lo hizo", sino "decidí X porque Y, y funciona así por
> dentro". Los Actos 2 y 3 *son* la demostración de que se entiende la solución.
>
> **El "cómo" (chain of thought del equipo):** el **Acto 1.5** narra sobre un canvas de
> **Excalidraw** el proceso real —tres personas con roles claros dirigiendo la IA: David
> (planner/arquitecto), Alejandro (builder con Claude Code) y Juan Felipe (QA humano +
> agéntico), apoyados en **Composio** como capa de integración/operación (migraciones,
> deploys, tooling). Es la evidencia más directa del criterio "entiéndanlo y explíquenlo ustedes".
> **Modelos usados (decir con precisión):** planeación con **Opus 4.8 en effort Max**;
> desarrollo con **Opus 4.8 en effort high**; en un punto se auditó con **Fable** para una
> segunda mirada —pero todo el desarrollo fue con Opus 4.8.
>
> **Detalle técnico que sí explicamos (Acto 2):** qué hace **cada una de las 12 tablas** de
> Supabase, y **para qué sirve cada variable de entorno** de Vercel y por qué existe (los
> "seams" mock↔real). Lo que no se explique, no se evalúa.

---

## Mapa de tiempos

| Acto | Bloque | Min | Peso |
|---|---|---|---|
| **0** | Cold open: qué es, con qué se construyó (Claude Code) | 0:00–0:40 | Encuadre |
| **1** | El dolor + producto funcionando (vendedor + contable + admin) | 0:40–4:00 | Contexto |
| **1.5** | **El cómo: nuestro proceso (Excalidraw)** — planner → builder → QA → **Composio** | 4:00–6:30 | Alto |
| **2** | Arquitectura: hexagonal · seguridad · realtime · **12 tablas** · **variables de entorno** | 6:30–10:00 | Alto |
| **3** | **La conexión con World Office (el corazón)** | 10:00–16:00 | **Máximo** |
| — | Cierre | 16:00–16:45 | — |

> Los tiempos son guía, no camisa de fuerza: el techo es 20 min y los Actos 1.5, 2 y 3
> pueden estirarse. Lo que sobra es Acto 1 (producto), no el "cómo" ni World Office.

---

## ACTO 0 · Cold open (0:00–0:40)
- **[PANTALLA]** Título limpio: *"E.M. Compañía · Plataforma de Cotización y Pedidos"*. Debajo, en pequeño, el stack: Next.js 16 · Supabase · arquitectura hexagonal. Opcional: el editor con el repo abierto de fondo.
- **[VOZ]** "Hola, soy [nombre]. Esto es la plataforma que construí para E.M. Compañía: cotizaciones y pedidos que van directo a World Office, listos para facturar. La construí con **Claude Code** como par de programación —lo digo de frente— pero en los próximos minutos no les voy a mostrar *que* la hizo una IA, sino que **yo entiendo cómo funciona por dentro**: las decisiones de arquitectura, por qué las tomé, y sobre todo cómo planteo la conexión con World Office. Vamos a mostrar y explicar todo, porque lo que no se ve, no se puede evaluar."
- **[NOTA]** Este encuadre es deliberado: responde al criterio del jurado de frente. Corto y con seguridad. No pedir disculpas por usar IA —al contrario.

---

## ACTO 1 · El dolor + el producto funcionando (contexto)

### Escena 1.1 — El problema (0:40–1:15)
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

### Escena 1.4 — El administrador (2:45–3:35)
- **[PANTALLA]** Panel admin (`/admin`): alta de usuario, carga de inventario por CSV, y el **tablero** con los 6 KPIs. Luego la sección **Canal WhatsApp (Kapso)**: mostrar el webhook + token y pulsar **"Probar el canal"** → aparece la cotización borrador creada.
- **[VOZ]** "El administrador controla todo sin depender de un técnico: crea vendedores y contables, sube el catálogo por CSV y ve el negocio en un tablero. Y el canal de WhatsApp lo prueba desde aquí mismo, sin instalar nada: pego el mensaje de un cliente en el simulador estilo WhatsApp, le doy *enviar*, y la plataforma crea una cotización borrador real que un vendedor revisa. Fíjense en el detalle técnico: primero un **parser** barato intenta entender el mensaje; solo si duda, llama a un **LLM (Claude Haiku)** —así no gastamos tokens en los mensajes fáciles— y el producto siempre se resuelve contra el catálogo real, nunca inventado. WhatsApp no es un módulo aparte: es otra cara del mismo backend."
- **[NOTA]** El canal WhatsApp está **implementado y funcional** (`/admin/whatsapp`, cascada parser→Haiku detrás de un puerto, config en BD con RLS). Mostrarlo en vivo. El badge del resultado dice "vía parser" o "vía LLM (Haiku)" según el caso —enviar un mensaje fácil (parser) y uno ambiguo (LLM) para que se vea la cascada. Transición dura hacia el Acto 2: baja el "modo demo", sube el "modo ingeniería".

### Escena 1.4b — Catálogo por WhatsApp + manejo de stock (opcional, ~40s)
- **[PANTALLA]** En el sandbox real de Kapso (o el simulador): pedir *"dame el catálogo"* → el agente **envía un PDF real** (generado en vivo desde la BD en `/api/catalogo/pdf`, con "Agotado" marcado). Luego cotizar un ítem agotado → aparece el **aviso ámbar** "sin stock suficiente". Opcional: intentar convertir ese borrador en pedido en el panel vendedor → error **"Stock insuficiente"**.
- **[VOZ]** "Dos detalles que muestran que esto está pensado. Uno: el catálogo que envía el agente por WhatsApp no es un archivo estático —es un **PDF generado en vivo desde la base de datos**, con precios actualizados y lo agotado marcado. Dos: el manejo de inventario tiene dos niveles. Cotizar es una **oferta**: puedes cotizar algo agotado, pero la plataforma te **avisa** que no hay stock. Convertir en **pedido** es el compromiso: ahí sí se **valida el inventario** y no te deja comprometer lo que no existe. Cotización flexible, pedido estricto."
- **[NOTA]** Refuerza rigor de negocio: el gate real de stock está en el pedido, no en la cotización. El catálogo PDF es una feature vendible (se regenera por llamado, sin cache). Endpoint `/api/catalogo/pdf`; validación en `convertirEnPedido` ("Stock insuficiente para convertir en pedido").

### Escena 1.4c — Nota de voz: el dolor original, resuelto (⭐ ~30s)
- **[PANTALLA]** En el sandbox de Kapso, el vendedor **manda una nota de voz** dictando el pedido (ej. *"regálame dos sellos de siete octavos y cinco capacitores de cuarenta"*). El agente la entiende y crea la cotización borrador → se ve aparecer en el panel.
- **[VOZ]** "Y aquí está lo que cierra el círculo con el problema original. El enunciado dice que hoy los pedidos entran por WhatsApp con **fotos y audios**. En vez de pelear contra ese hábito, lo **absorbemos**: el vendedor manda una **nota de voz**, Kapso la transcribe, y esa transcripción entra por **exactamente la misma tubería** —el mismo parser, el mismo LLM, la misma búsqueda en el catálogo— y queda la cotización lista. No tuve que tocar el backend: como el canal ya recibe lenguaje natural, el audio transcrito encaja sin reescribir nada. Ese es el pago del diseño hexagonal."
- **[NOTA]** ⭐ **Beat de alto impacto** —conecta directo con el dolor del enunciado y demuestra el seam (texto/audio = misma entrada). Confirmado funcionando en el sandbox de Kapso (Workflow agent, sin Hermes). Graba una nota de voz clara y corta.

---

## ACTO 1.5 · El cómo — cómo llegamos aquí (Excalidraw)

> Se narra dibujando sobre un **canvas de Excalidraw**. Este acto es la respuesta directa
> al criterio del jurado "entiéndanlo y explíquenlo ustedes": muestra el **chain of thought
> del equipo** —tres personas con roles claros dirigiendo la IA con intención—, no a la IA
> haciendo magia. Se va revelando el diagrama por partes mientras se cuenta.

### Escena 1.5.1 — El origen: David como planner/arquitecto (4:00–4:50)
- **[PANTALLA]** Excalidraw: nodo **"Brief del concurso"** → flecha a **"Claude · Opus 4.8 · effort Max (rol: Planner)"** → tres cajitas de salida: `CLAUDE.md`, `Plan/Roadmap`, `WORLD-OFFICE-INTEGRATION.md (deep research)`. Al lado, abrir los 3 archivos reales en el repo.
- **[VOZ]** "Esto no empezó en el código, empezó con una decisión de arquitectura. David, de nuestro equipo, copió el brief del concurso a un Google Doc y se lo dio a Claude —Opus 4.8 en effort Max— con una instrucción muy concreta: 'actúa como planner del proyecto, dame ideas fuera de la caja, escríbeme un CLAUDE.md que gobierne todo el repo, y hazme un deep research de cómo integrar con World Office'. De ahí salieron tres archivos: el plan, el CLAUDE.md y la investigación de la API de World Office. David le pasó esos tres archivos a Alejandro, y ese fue el arranque de todo el proyecto."
- **[NOTA]** Mostrar los archivos reales (`CLAUDE.md`, `docs/WORLD-OFFICE-INTEGRATION.md`, `docs/ROADMAP.md`) prueba que el chain of thought quedó documentado, no improvisado. El deep research de WO es justo lo que más puntúa —se retoma a fondo en el Acto 3.

### Escena 1.5.2 — El build: Alejandro como builder con Claude Code (4:50–5:30)
- **[PANTALLA]** Excalidraw: una línea de tiempo de etapas —`Desarrollo local` → `GitHub (versionado)` → `Supabase (datos · auth · realtime)` → `Deploy Vercel` → `Testing` → `Canal WhatsApp (Kapso)`. Intercalar **pantallazos reales** de sesiones de Claude Code y del repo evolucionando (commits, PRs).
- **[VOZ]** "Alejandro tomó esos tres archivos e hizo de builder con Claude Code, sesión tras sesión —y las decisiones fueron nuestras. La plataforma se construyó por etapas: primero el esqueleto y el desarrollo local, luego conectamos GitHub para versionar todo, después Supabase para datos, autenticación y realtime, el despliegue en Vercel, las rondas de testing, y por último el canal de WhatsApp con Kapso. Todo el desarrollo corrió con Opus 4.8 en effort high."
- **[NOTA]** Los pantallazos de evolución (historial de PRs #10 en adelante, sesiones de QA) dan credibilidad. La línea de etapas en Excalidraw se dibuja mientras se narra.

### Escena 1.5.3 — El QA: Juan Felipe, humano + agéntico (5:30–6:00)
- **[PANTALLA]** Excalidraw: nodo **"QA"** que se ramifica en **"QA humano (Juan Felipe)"** y **"QA agéntico (Claude Code)"**; una anotación al margen: *"auditoría con Fable en un punto"*. Al lado, `docs/QA6-PLAN.md` / `docs/QA6-HALLAZGOS.md`.
- **[VOZ]** "Y antes de dar nada por bueno, Juan Felipe hizo QA en dos frentes: humano —probando los flujos como un usuario real— y agéntico —corriendo Claude Code para auditar el código por rol y por componente contra los requisitos. En un punto incluso auditamos la plataforma con Fable, para tener una segunda mirada; pero, para que quede claro, todo el desarrollo se hizo con Opus 4.8. Esas rondas de QA están documentadas en el repo."
- **[NOTA]** Cerrar el canvas con el diagrama completo: **David (planner) → Alejandro (builder) → Juan Felipe (QA)**, los tres dirigiendo a la IA, apuntando a "Producto entregado".

### Escena 1.5.4 — Composio: la columna vertebral de integración y operación (6:00–6:30)
- **[PANTALLA]** Excalidraw: un nodo central **"Composio"** conectado a `Supabase`, `Vercel`, `GitHub`, `Google`… (500+ apps). Opcional: una captura de una acción real ejecutada por Composio (aplicar la migración, o revisar el deploy).
- **[VOZ]** "Y hay una pieza que fue clave en todo esto: **Composio**. Es la capa que nos conectó de forma segura a las herramientas —Supabase, Vercel, GitHub, Google— desde un solo lugar, sin cablear cada API a mano ni andar copiando tokens. Con Composio **aplicamos migraciones a la base de datos, verificamos el estado de los despliegues en Vercel y operamos la infraestructura sin salir del flujo de trabajo**. En vez de perder tiempo en el pegamento entre servicios, nos concentramos en el producto. Esa fue nuestra columna vertebral de integración y operación —y también fue una decisión deliberada, con acciones trazables."
- **[NOTA]** Si se puede, mostrar una acción real de Composio (la migración de `whatsapp_config` aplicada, o el chequeo del deploy). Refuerza que hasta la operación fue dirigida por nosotros, no improvisada.

### Escena 1.5.5 — Puente al detalle técnico (cierre del acto)
- **[VOZ]** "Ese es el cómo: tres roles humanos —planner, builder y QA— dirigiendo la IA con intención y apoyados en Composio para operar, no dejando nada a la improvisación. Ahora sí, entremos a *cómo funciona por dentro* lo que construimos."
- **[NOTA]** Transición del Excalidraw al editor de código. De aquí en adelante, el peso es técnico.

---

## ACTO 2 · Cómo lo construí (arquitectura)

> A partir de aquí: pantalla dividida entre **código real del repo** y **diagramas**. Se
> narra sobre el código, no sobre slides genéricos. **Los timecodes por escena son
> indicativos** —lo que importa es el orden y que cada punto técnico respire.

### Escena 2.0 — Con qué y cómo lo construí (4:00–4:30)
- **[PANTALLA]** El editor con el repo: estructura de carpetas (`features/`, `core/ports`, `core/adapters`, `supabase/`), y un vistazo al historial de commits.
- **[VOZ]** "Antes de entrar al detalle: el stack es Next.js 16 con TypeScript estricto, React 19, Supabase para datos, autenticación y realtime, y Vercel para el despliegue. Lo construí con Claude Code, iterando en decisiones que tomé yo: qué patrón de arquitectura, cómo modelar los datos, cómo aislar World Office. Donde tuve dudas de cómo funcionaba algo, pregunté y lo estudié hasta entenderlo —y justo por eso se los puedo explicar ahora. Nada de lo que sigue es una caja negra para mí."
- **[NOTA]** Cumple el pedido del jurado: decir qué se usó, con confianza, y encuadrar que lo que viene es *comprensión demostrada*. 30 segundos, sin extenderse.

### Escena 2.1 — La decisión de arquitectura: Hexagonal (4:30–5:30)
- **[PANTALLA]** El diagrama de `docs/ARCHITECTURE.md` (features → ports → adapters). Al lado, `src/core/ports/world-office.port.ts` abierto.
- **[VOZ]** "La regla de oro del proyecto: la lógica de negocio no conoce el mundo exterior. No sabe que existe World Office ni Gmail. Habla con **puertos** —interfaces— y en el arranque se le inyecta un **adapter** concreto según el entorno. En el concurso corre el `WorldOfficeMockAdapter`; en producción, el `WorldOfficeApiAdapter`. Ambos implementan exactamente el mismo contrato, `WorldOfficePort`. ¿Por qué importa esto? Porque **pasar de simulación a producción es cambiar una variable de entorno** —`WORLD_OFFICE_ADAPTER=mock` a `real`— sin tocar una sola línea de dominio. Ese es el corazón de por qué puedo entregar el 90% hoy y que el 10% encaje sin fricción."
- **[NOTA]** Mostrar en `.env.example` la línea `WORLD_OFFICE_ADAPTER=mock` y, en `src/lib/container.ts`, el composition root que inyecta el adapter. Es la prueba visual del argumento.

### Escena 2.2 — Datos, autenticación y seguridad (4:00–4:50)
- **[PANTALLA]** `supabase/migrations/…_rls_policies.sql`. Resaltar 2–3 políticas: `cotizaciones_vendedor` (el vendedor solo ve lo suyo), `pedidos_select` (contable/admin ven todo), y los helpers `current_rol()` / `es_admin()` con `security definer` + `search_path`.
- **[VOZ]** "Los datos, la autenticación y el realtime son Supabase —Postgres con Row Level Security. La seguridad no vive en la interfaz: vive en la base de datos. Cada tabla de negocio tiene RLS: el vendedor solo ve sus cotizaciones, el contable ve todos los pedidos, el administrador ve todo. Y no confío solo en RLS: cada server action revalida el rol en el servidor con `requireRol`. Los helpers de rol son `security definer` con `search_path` fijo, que es la forma correcta de evitar recursión de políticas e inyección por search_path. Un usuario autenticado no puede entrar a un panel que no es suyo ni por navegación directa —lo bloquean los guards de layout y el middleware."
- **[NOTA]** Aquí es válido mencionar que hsubo el listón en QA: la desactivación de un usuario ahora corta la sesión viva desde el middleware, y un admin no puede auto-bloquearse. Demuestra rigor.

### Escena 2.3 — Realtime, notificaciones y dominio testeado (4:50–5:30)
- **[PANTALLA]** `src/features/orders/components/notificaciones-bell.tsx` (suscripción Realtime) y, en paralelo, la terminal con `pnpm test` → **10/10 verdes**. Mostrar `src/core/domain/` con `idempotency.ts`, `wo-retry.ts`, `cotizacion.ts` y sus `.test.ts`.
- **[VOZ]** "El panel del contable usa Supabase Realtime: cuando se crea un pedido, la campana se enciende sola. Las notificaciones por correo están detrás de un `NotificationPort` —mock en el concurso, Gmail en producción, mismo patrón puerto/adapter. Y la lógica que de verdad no puede fallar —cómo se arma la idempotencia, cómo se clasifica un error de World Office como reintentable o permanente, cómo se calcula una cotización, cómo el parser interpreta un mensaje de WhatsApp— es **dominio puro, sin dependencias externas, y está cubierto por tests**. Diecisiete pruebas, todas verdes. Eso me deja refactorizar con red."
- **[NOTA]** `pnpm test` → **17/17 verdes** (dominio: cotización, idempotencia, clasificación de errores WO, parser de pedidos).

### Escena 2.4 — El modelo de datos: 12 tablas, cada una con un porqué (6:00–6:50)
- **[PANTALLA]** Supabase → Table Editor (o el diagrama de `docs/DATA-MODEL.md`). Ir señalando cada grupo de tablas mientras se nombran.
- **[VOZ]** "El modelo de datos son **doce tablas** en Postgres, y ninguna está de adorno —las agrupo por función:
  **Identidad y acceso:** `profiles` (los usuarios y su rol: vendedor, contable, administrador) y `clientes` (los clientes con su descuento propio y el mapeo al 'tercero' de World Office —aquí también vive el cliente 'Canal WhatsApp').
  **Catálogo:** `productos` (código contable, descripción, precio de lista; la fuente de verdad es World Office) e `inventario` (existencias por producto y bodega —lo que hace que el stock se vea en vivo y que lo agotado no se pueda cotizar).
  **Transacción:** `cotizaciones` y `cotizacion_items`, `pedidos` y `pedido_items`. En las líneas guardamos **snapshots** —congelamos código, descripción y precio al momento de crear— para que el documento sea fiel aunque el catálogo cambie después.
  **Integración y resiliencia:** `wo_outbox` (la cola de envío a World Office con su llave de idempotencia —el corazón de la robustez: si WO está caído, el pedido no se pierde) y `notificaciones` (los avisos al contable, en tiempo real).
  **Gobierno:** `audit_log` (auditoría de toda acción sensible: crear un usuario, facturar, un pedido por WhatsApp) y `whatsapp_config` (el token y el vendedor del canal, administrable desde el panel).
  Y todas, sin excepción, con **Row Level Security**: la seguridad vive en la base, no en la pantalla."
- **[NOTA]** No leer las 12 como lista plana —narrar por los 5 grupos y señalarlos en el Table Editor. El punto que suma: cada tabla responde a un requisito, y los *snapshots* + el *outbox* son decisiones de robustez, no accidentes.

### Escena 2.5 — Los "seams": todo se configura por variable de entorno (6:50–7:40)
- **[PANTALLA]** Vercel → Environment Variables (la lista real), al lado de `.env.example` y `src/lib/container.ts` (el composition root).
- **[VOZ]** "Y esto conecta con la arquitectura: **cada frontera con el mundo exterior es una variable de entorno**, y todas se resuelven en un único punto de composición, `container.ts`. En Vercel:
  `WORLD_OFFICE_ADAPTER` —mock o real— es el seam estrella: pasar del concurso a producción es cambiar esta variable, sin tocar dominio.
  `NOTIFICATION_ADAPTER` —mock o gmail— hace lo mismo con las notificaciones.
  `INTERPRETE_ADAPTER` —mock o haiku— decide si el canal de WhatsApp usa solo el parser o también el LLM.
  `ANTHROPIC_API_KEY` es la clave de Haiku y, como toda clave, **vive solo en el servidor** —nunca llega al navegador.
  `SUPABASE_SERVICE_ROLE_KEY` es la llave privilegiada que usa el worker para procesar el outbox; también solo servidor.
  Y las `NEXT_PUBLIC_*` son las únicas que llegan al cliente —y son seguras porque detrás está la Row Level Security.
  El patrón es deliberado: **secretos solo en el servidor, y cada integración se activa o se simula con una variable**. Por eso el 90% está entregado hoy y el 10% de producción es configuración, no reescritura."
- **[NOTA]** Mostrar la lista real de Vercel mientras se nombran. Aquí el argumento 'mock↔real = 1 variable' se **generaliza a todos los seams** —es el corazón del diseño, dicho una vez más con evidencia en pantalla.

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

> **Entrega:** video de **YouTube, máximo 20 min**. Fecha límite **7 de julio, 11:59 pm**.
> Se recibe **solo por la plataforma** del concurso. Regla de oro: *lo que no esté dicho y
> mostrado en el video, no se puede calificar.*

**Antes de grabar:**
- [ ] Grabar contra el **deploy de Vercel** (no hace falta `.env.local`); confirmar que tiene datos seed cargados.
- [ ] Entorno con datos seed cargado (usuarios de los 3 roles, catálogo, cliente "Canal WhatsApp", algunas cotizaciones/pedidos de ejemplo).
- [ ] Migración `whatsapp_config` aplicada y `/admin/whatsapp` probado (enviar un mensaje fácil → "vía parser"; uno ambiguo → "vía LLM (Haiku)" si `INTERPRETE_ADAPTER=haiku`).
- [ ] Dos sesiones/ventanas listas (vendedor + contable) para el split-screen del realtime (Escena 1.3).
- [ ] **Canvas de Excalidraw preparado** para el Acto 1.5 (diagrama de proceso: brief → planner → 3 archivos → builder/etapas → QA), con capas para ir revelando por escena.
- [ ] Los **3 archivos de origen** abiertos para la Escena 1.5.1: `CLAUDE.md`, `docs/WORLD-OFFICE-INTEGRATION.md`, `docs/ROADMAP.md`.
- [ ] Pantallazos de evolución del repo listos (historial de PRs, sesiones de Claude Code) para la Escena 1.5.2.
- [ ] Nodo **Composio** en el Excalidraw (Escena 1.5.4) + captura de una acción real (migración aplicada / chequeo de deploy).
- [ ] **Supabase → Table Editor** abierto (12 tablas) para la Escena 2.4.
- [ ] **Vercel → Environment Variables** abierto (lista real) para la Escena 2.5.
- [ ] `pnpm test` grabable en verde (**17/17**) para la Escena 2.3.
- [ ] `docs/WORLD-OFFICE-INTEGRATION.md` abierto y navegable por secciones (§2.1, §2.4, §2.5, §2.6, §4, §5, §6, §8).
- [ ] `src/core/ports/world-office.port.ts`, `src/core/domain/idempotency.ts`, `wo-retry.ts`, `wo-worker.ts`, `container.ts` abiertos en pestañas.

**Sobre construir con IA (Acto 0, 1.5 y 2.0):**
- [ ] Decir con confianza que se usó Claude Code, y qué stack se usó.
- [ ] Nombrar los **roles humanos**: David (planner/arquitecto), Alejandro (builder), Juan Felipe (QA) — la IA se dirigió, no improvisó.
- [ ] Ser preciso con los modelos: **planeación Opus 4.8 effort Max**, **desarrollo Opus 4.8 effort high**, **auditoría con Fable** en un punto (pero el desarrollo fue Opus 4.8).
- [ ] Encuadrar que el video demuestra **entendimiento**, no autoría de la herramienta: cada afirmación técnica narrada como decisión propia ("decidí X porque Y").
- [ ] Nunca decir "Claude lo hizo y no sé cómo" — el jurado penaliza justo eso.

**"No te saltes esto" (lo que más puntúa — Acto 3):**
- [ ] El argumento `mock ↔ real = 1 variable de entorno` dicho al menos 2 veces (Acto 2 y cierre).
- [ ] Las rarezas del payload real (`reglones`, strings, dos terceros) mostradas en pantalla.
- [ ] Idempotencia sobre `numero+prefijo+idEmpresa+documentoTipo` explicada con el test pasando.
- [ ] Clasificación de errores (reintentable/permanente/idempotente) con la tabla del glosario a la vista.
- [ ] El orden contabilizar → facturar justificado por el error `DOCUMENTO_NO_CONTABILIZADO`.
- [ ] Decir explícitamente "no estamos adivinando: esto viene del Swagger y del glosario oficiales".

**Ritmo:** Acto 1 ágil (es contexto). En Actos 2–3, bajar el ritmo y dejar respirar cada
punto técnico —el jurado dijo que el detalle es lo que puntúa.
