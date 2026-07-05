# Opciones de Despliegue — dónde y cómo vivir en producción

> Evaluación de las alternativas para poner la plataforma al servicio del cliente, con su
> manual de despliegue y operación. La vía **actual** (Vercel) está detallada en
> `DEPLOYMENT.md`; aquí se compara contra **servidor propio (Hostinger)** y **servidor del
> cliente**, y se recomienda.

---

## 0. Qué se despliega (y qué NO)

Punto clave para decidir con claridad:

- **Lo que se despliega** es la aplicación Next.js (frontend + servidor: Server Actions,
  RSC, route handlers). Es **dinámica**: necesita un proceso Node.js corriendo, no es un
  sitio estático.
- **Lo que NO se despliega:** la base de datos, la autenticación y el tiempo real viven en
  **Supabase Cloud** en *todas* las opciones. El servidor de la app es **sin estado**
  (stateless): si se daña, se reinstala sin perder un solo dato. Autohospedar Supabase es
  técnicamente posible pero **no se recomienda** (complejidad alta de operación y backups
  para cero beneficio en este caso).
- En cualquier opción, el servidor necesita **salida a internet** hacia Supabase y (en
  go-live) hacia la API de World Office.

```
[Usuarios] ──HTTPS──> [App Next.js]  ← esto es lo que eliges dónde correr
                          │
                          ├──> Supabase Cloud (BD + Auth + Realtime)   ← fijo
                          └──> World Office Cloud API                  ← fijo (go-live)
```

---

## 1. Opción A — Vercel (la actual) ⭐ Recomendada

**Cómo funciona:** Vercel es una plataforma hecha por los creadores de Next.js. Se conecta
al repo de GitHub y **cada push a `main` despliega solo**; cada PR genera una **URL de
vista previa** para revisar antes de publicar. SSL, dominio, escalado y caídas del servidor
son problema de Vercel, no nuestro.

| Aspecto | Detalle |
|---|---|
| Tiempo de puesta en marcha | ~10 minutos (ya está hecho) |
| Despliegue de cambios | Automático con `git push` (CD) + previews por PR |
| Mantenimiento del servidor | **Ninguno** (no hay servidor que administrar) |
| SSL / dominio | Automático; dominio propio con un registro DNS |
| Costo | Plan Hobby US$0 (proyectos personales) · **Pro US$20/mes** para uso comercial del cliente |
| Riesgo operativo | El más bajo de las tres opciones |

**Manual:** ya escrito y vigente → `DEPLOYMENT.md` (incluye variables de entorno y la
configuración de recuperación de contraseña en Supabase).

---

## 2. Opción B — Servidor propio en Hostinger (VPS)

Hostinger **compartido/WordPress no sirve** (no ejecuta Node.js persistente): se necesita un
**VPS** (servidor virtual). El plan de entrada (1–2 vCPU, 4 GB RAM) sobra para 3 vendedores;
cuesta aproximadamente **US$5–10/mes**.

Hay dos variantes; la B2 es la recomendada si se elige esta opción:

### B1 — Clásica: Node + PM2 + Nginx (control total, más comandos)

**Manual de despliegue (una sola vez):**

```bash
# 1. Crear el VPS en hPanel de Hostinger: Ubuntu 24.04 LTS. Anotar la IP.
# 2. Entrar por SSH y preparar el sistema
ssh root@<IP>
adduser deploy && usermod -aG sudo deploy       # no operar como root
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable

# 3. Instalar Node 22 + pnpm
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs nginx
corepack enable && corepack prepare pnpm@latest --activate

# 4. Clonar y configurar la app
su deploy && cd ~ && git clone https://github.com/agr-git/em-compania-platform.git
cd em-compania-platform
cp .env.example .env.local     # llenar con los valores reales (Supabase, adapters…)

# 5. Construir y dejar corriendo con PM2 (revive la app si el proceso muere o el VPS reinicia)
pnpm install --frozen-lockfile && pnpm build
npm i -g pm2
pm2 start "pnpm start" --name em-compania && pm2 save && pm2 startup

# 6. Nginx como puerta de entrada (proxy inverso hacia el puerto 3000)
#    /etc/nginx/sites-available/em-compania → proxy_pass http://127.0.0.1:3000
#    con el dominio en server_name; luego:
ln -s /etc/nginx/sites-available/em-compania /etc/nginx/sites-enabled/ && nginx -s reload

# 7. Dominio + SSL gratis (Let's Encrypt)
#    DNS: registro A del dominio → IP del VPS. Después:
apt install -y certbot python3-certbot-nginx && certbot --nginx -d plataforma.emcompania.com
```

**Actualizar la app (cada cambio aprobado en `main`):**

```bash
cd ~/em-compania-platform && git pull && pnpm install --frozen-lockfile && pnpm build && pm2 reload em-compania
```

(Automatizable con un GitHub Action que entre por SSH y ejecute esa línea al mergear a
`main` — pedirlo cuando se elija esta opción.)

### B2 — Con panel: Docker + Coolify (lo más parecido a Vercel en tu propio VPS)

Hostinger ofrece el VPS con **Coolify preinstalado** (plantilla en hPanel). Coolify es un
panel open-source que se conecta a GitHub y hace lo que Vercel: **deploy automático al hacer
push, SSL automático, logs y reinicios desde una interfaz web**, sin tocar Nginx ni PM2.

1. Crear el VPS eligiendo la plantilla **Coolify** en hPanel.
2. Abrir el panel de Coolify, conectar el repo de GitHub, elegir rama `main`.
3. Framework: Next.js (build `pnpm build`, start `pnpm start`); cargar las variables de
   entorno de `.env.example` con valores reales.
4. Apuntar el dominio (registro A → IP) y activar SSL automático.
5. Cada merge a `main` despliega solo, igual que Vercel.

### Operación y mantenimiento (ambas variantes)

| Tarea | Frecuencia | Cómo |
|---|---|---|
| Parches del sistema operativo | Mensual | `apt update && apt upgrade` (o activar unattended-upgrades) |
| Monitoreo de caídas | Continuo | UptimeRobot (gratis) apuntando a la URL + alerta al correo |
| Logs de la app | Al investigar | `pm2 logs em-compania` (B1) o panel de Coolify (B2) |
| Backups | — | El servidor es **stateless**; los datos los respalda Supabase (backups diarios en plan Pro). Nada que respaldar en el VPS |
| Renovación SSL | Automática | certbot/Coolify renuevan solos |
| Actualizar la app | Por release | Línea de actualización (B1) o automático (B2) |

**Nota:** al cambiar de dominio, actualizar `NEXT_PUBLIC_APP_URL` y las **Redirect URLs** de
Supabase (ver `DEPLOYMENT.md §Recuperación de contraseña`).

---

## 3. Opción C — Servidor del cliente

Si E.M. exige alojar en su propia infraestructura, la app corre en cualquier servidor que
cumpla los **requisitos mínimos**:

| Requisito | Valor |
|---|---|
| Sistema | Linux (Ubuntu 22.04+ recomendado) o cualquier host con Docker |
| Runtime | Node.js **22+** (o Docker) |
| Recursos | 1–2 vCPU, **2 GB RAM mínimo** (4 GB holgado), 20 GB disco |
| Red | Salida HTTPS a `*.supabase.co` y (go-live) a `api.worldoffice.cloud`; entrada 443 |
| Dominio + SSL | Un subdominio del cliente + certificado (Let's Encrypt sirve) |

**Manual de despliegue:** idéntico al **B1** (los pasos no dependen de Hostinger). Para
máxima portabilidad —"instálelo su equipo de sistemas donde quiera"— se puede entregar la
app **dockerizada**; el `Dockerfile` (multi-stage con `output: "standalone"` de Next) se
agrega al repo cuando esta opción se confirme, para no cargar el repo con artefactos que
nadie usa hoy.

**Qué pedirle al cliente antes de empezar:** acceso SSH o a su panel, el subdominio a usar,
quién aplica actualizaciones (¿su equipo de sistemas o nosotros con acceso?), y política de
parches del servidor. **Riesgo a dejar por escrito:** si su servidor se cae o queda sin
parches, la disponibilidad deja de estar bajo nuestro control.

---

## 4. Comparación y recomendación

| Criterio | A · Vercel | B · VPS Hostinger | C · Servidor del cliente |
|---|---|---|---|
| Puesta en marcha | ⭐ minutos | horas (B2) a un día (B1) | días (depende del cliente) |
| Despliegue de cambios | Automático + previews | Automático (B2) / 1 comando (B1) | Manual o a convenir |
| Mantenimiento | Ninguno | Bajo–medio (SO, monitoreo) | Fuera de nuestro control |
| Costo mensual | US$0–20 | US$5–10 | El del cliente |
| Control de la máquina | No (y no hace falta) | Total | Del cliente |
| Riesgo operativo | Mínimo | Medio | El más alto |

**Recomendación (la más sencilla, rápida y efectiva): quedarse en Vercel (A).** Cero
servidores que cuidar, previews por PR que ya usamos para revisar en equipo, y el costo es
menor que el tiempo de administración de un VPS.

- Si el requisito es "**servidor nuestro**": **Hostinger VPS con Coolify (B2)** — conserva
  el flujo automático tipo Vercel con costo fijo bajo; B1 solo si se quiere control total
  sin panel.
- **Servidor del cliente (C)** solo si es una exigencia contractual de E.M.; en ese caso,
  entregar dockerizado y dejar el reparto de responsabilidades por escrito.

En las tres opciones, Supabase Cloud sigue siendo la base de datos: migrar de una opción a
otra después es **solo mover la app** (unas horas), así que esta decisión no encierra a nadie.
