<div align="center">

<img src="public/pwa-192.png" alt="Cuotero" width="88" height="88">

# Cuotero · Web

**Cobranza de ventas a cuotas, en el celular.**
PWA de Comercial "Flores" (Carabayllo, Lima) para cobrar en la calle, con una mano y con mala señal.

![Nuxt 4](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?logo=tailwindcss&logoColor=white)
![shadcn-vue](https://img.shields.io/badge/shadcn--vue-new--york-111111)
![PWA](https://img.shields.io/badge/PWA-offline-5A0FC8?logo=pwa&logoColor=white)
![Supabase Auth](https://img.shields.io/badge/Supabase-Auth-3FCF8E?logo=supabase&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?logo=cloudflare&logoColor=white)

<img src="docs/img/hero.png" alt="Cobranza de hoy, registrar pago y ficha del pedido" width="820">

<sub>Capturas con clientes inventados.</sub>

</div>

---

## Contenido

- [Qué resuelve](#qué-resuelve)
- [Pantallas](#pantallas)
- [Respaldo en Excel](#respaldo-en-excel)
- [Copia de seguridad](#copia-de-seguridad)
- [Cómo está hecha](#cómo-está-hecha)
- [Desarrollo](#desarrollo)
- [Despliegue en Cloudflare Pages](#despliegue-en-cloudflare-pages)
- [Publicar una actualización](#publicar-una-actualización)
- [Problemas comunes](#problemas-comunes)

## Qué resuelve

Las ventas a cuotas se anotaban en tarjetas de papel. Cuotero las reemplaza con una app que:

- Dice **a quién cobrar hoy**: atrasados, a quién le toca, promesas para hoy y próximas promesas.
- Registra un **pago en 3 toques** ("Pagó" → monto → "Registrar"), de cualquier monto.
- Guarda el **seguimiento**: no respondió, no pudo, sin fecha, prometió pagar (con fecha).
- Muestra cada pedido **como la tarjeta de papel**: fecha · cuota · saldo.
- **Funciona sin señal**: muestra lo último guardado y deja en cola los pagos hasta que vuelva la conexión.
- Descarga **todo el negocio en Excel** para tener un respaldo.
- Guarda sola una **copia de seguridad completa cada noche** (privada) y avisa si deja de hacerse.

La API (saldo, calendario de cobro, validaciones) está en [`cuotero-backend`](https://github.com/Jheremy-Conca/Cuotero-backend).

## Pantallas

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/img/cobranza.png" alt="Cobranza de hoy" width="200"><br><b>Cobranza de hoy</b></td>
    <td align="center" width="25%"><img src="docs/img/pago.png" alt="Registrar pago" width="200"><br><b>Registrar pago</b></td>
    <td align="center" width="25%"><img src="docs/img/clientes.png" alt="Clientes" width="200"><br><b>Clientes</b></td>
    <td align="center" width="25%"><img src="docs/img/pedido.png" alt="Ficha del pedido" width="200"><br><b>Pedido</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/nuevo.png" alt="Nuevo pedido" width="200"><br><b>Nuevo pedido</b></td>
    <td align="center"><img src="docs/img/productos.png" alt="Productos" width="200"><br><b>Productos</b></td>
    <td align="center"><img src="docs/img/login.png" alt="Ingreso" width="200"><br><b>Ingreso</b></td>
    <td></td>
  </tr>
</table>

| Ruta | Pantalla | Qué hace |
|---|---|---|
| `/` | Cobranza de hoy | Atrasados, toca hoy, promesas para hoy y próximas. Filtro por zona y por último aviso. Total sugerido del día. |
| `/clientes` | Clientes | Búsqueda por nombre, teléfono o zona; deuda de cada uno; **Descargar Excel** al final. |
| `/clientes/:id` | Cliente | Datos, pedidos y deuda total. |
| `/pedidos` | Pedidos | Todos los pedidos con cuadros grandes: deben, atrasados, al día, pagados, recogidos y todos; búsqueda por cliente o producto. |
| `/pedidos/:id` | Pedido | Saldo, atraso, historial de pagos y productos agregados, seguimientos, foto de la tarjeta, **Agregar producto**. |
| `/pedidos/nuevo` | Nuevo pedido | Productos del catálogo o texto libre; el total sigue a la suma hasta que se edita. |
| `/migrar` | Migrar tarjeta | Pasar una tarjeta de papel ya empezada: foto, saldo actual y próximo cobro. |
| `/productos` | Productos | Registro del catálogo (nombre, categoría, archivar). Sin precio ni stock: el precio se pone en cada pedido. |
| `/login` | Ingreso | Correo y contraseña del dueño (Supabase Auth). |

## Respaldo en Excel

"Descargar Excel" pide los datos frescos a `GET /respaldo` y arma el `.xlsx` **en el mismo celular**, sin servidor
(`fflate` + un escritor OOXML propio en `app/utils/excel.js`). Se abre en la hoja **Clientes**:

<img src="docs/img/excel-clientes.png" alt="Hoja Clientes del Excel" width="100%">

<sub>Vista de la hoja Clientes (algunas columnas) con datos inventados.</sub>

| Hoja | Contenido |
|---|---|
| **Resumen** | Clientes, pedidos, atrasados, total vendido, ya pagado, deuda total, cobrado con Cuotero. |
| **Clientes** | Control por cliente: qué debe, compró, ya pagó, debe, cuota, último pago, próximo cobro, días de atraso. |
| **Pedidos** | Cada pedido con precio, agregados, pagado, saldo, cuota, frecuencia, próximo cobro y estado. |
| **Pagos · Agregados · Seguimientos · Productos** | El detalle de cada movimiento. |

Encabezado verde con filtros, filas alternas, deuda resaltada en ámbar/rojo, lo pagado en verde y atrasos en rojo.
Conviene descargarlo cada semana y guardarlo en Drive o en el correo.

## Copia de seguridad

Debajo del Excel, en **Clientes**, la tarjeta *Copia de seguridad* (`app/components/CopiasSeguridad.vue`) muestra la
última copia automática (la API la hace cada noche a las 3:00 a. m. en un bucket privado). Si la última tiene más de
2 días avisa en rojo. Cada copia guardada se baja como **Excel** (las cuentas de cada cliente como estaban ese día,
mismas hojas que el respaldo) o como archivo para restaurar. También se puede **hacer y descargar una al momento**. Para restaurar
una copia, ver el README del backend (`npm run db:restaurar`).

## Cómo está hecha

```mermaid
flowchart LR
  subgraph Celular["📱 Celular (PWA)"]
    UI["Nuxt 4 SPA<br/>shadcn-vue + Tailwind"]
    SW["Service worker<br/>(caché de la app)"]
    LS[("localStorage<br/>copia de GET + cola")]
  end
  UI -- "email + contraseña" --> AUTH["Supabase Auth"]
  UI -- "Bearer token" --> API["cuotero-api<br/>Cloudflare Workers"]
  UI <--> LS
  UI -- "foto (URL firmada)" --> ST["Supabase Storage<br/>bucket privado"]
```

| Pieza | Dónde |
|---|---|
| Formato de soles, fechas y patrón de cobro | `app/utils/formato.js` |
| Cliente de la API: token, caché de GET y **cola sin señal** con candado (nunca envía dos veces) | `app/utils/clienteApi.js` |
| Líneas de un pedido e historial (pagos + agregados) | `app/utils/lineas.js`, `app/utils/historial.js` |
| Excel: hojas y generador `.xlsx` | `app/utils/respaldo.js`, `app/utils/excel.js` |
| Datos con copia guardada, registros con cola, sesión, fotos | `app/composables/` |
| Componentes de UI (shadcn-vue convertido a JS) | `app/components/ui/` |

Decisiones de diseño:

- **El saldo oficial lo calcula la API.** La web solo previsualiza el "saldo después" al registrar un pago.
- **Pensada para una mano**: botones grandes, listas en lugar de tablas anchas, probada en 320×568.
- **JavaScript sin TypeScript**, textos en español (Perú), soles `S/ 1,450.00`, fechas `YYYY-MM-DD` y "hoy" en hora de Lima.

## Desarrollo

Requisitos: Node 20+ y la API corriendo (ver `cuotero-backend`).

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

Abre http://localhost:3000. La API debe permitir ese origen en `WEB_ORIGIN`.

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo en :3000 |
| `npm test` | Pruebas de utilidades puras con `node --test` |
| `npm run build` | `nuxt generate` → `dist/` (SPA estática con service worker) |
| `npm run preview` | Sirve `dist/` con wrangler (prueba real de la PWA) |
| `npm run deploy` | Build + `wrangler pages deploy` |

Variables (`.env`, no se sube al repo):

| Variable | Ejemplo |
|---|---|
| `NUXT_PUBLIC_API_URL` | `http://localhost:8787` en desarrollo; la URL de Workers al publicar |
| `NUXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NUXT_PUBLIC_SUPABASE_ANON_KEY` | anon key del proyecto (pública por diseño) |

## Despliegue en Cloudflare Pages

Las variables `NUXT_PUBLIC_*` se leen **al construir** y quedan dentro de la web publicada. Para publicar desde tu
computadora, el `.env` debe tener la API de producción, no `localhost`:

```bash
NUXT_PUBLIC_API_URL=https://cuotero-api.<cuenta>.workers.dev
NUXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

```bash
npm run deploy
```

También se puede conectar el repo en Cloudflare Pages: comando `npm run build`, carpeta `dist` y las tres variables
`NUXT_PUBLIC_*` en el proyecto. La anon key es pública por diseño: las tablas tienen RLS sin acceso para `anon`.

## Publicar una actualización

Después de unir un PR en GitHub, en PowerShell dentro de la carpeta `Cuotero-frontend`:

```bash
git pull
```

```bash
npm install
```

```bash
npm run deploy
```

`npm install` solo hace falta si cambió `package.json`. Si también hay cambios en el backend, publicar **primero el
backend**. Luego, en el navegador, **Ctrl+Shift+R** (en el celular, cerrar y volver a abrir la app).

## Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| "Sin conexión" y errores a `localhost:8787` | El `.env` tenía `NUXT_PUBLIC_API_URL=http://localhost:8787` al construir. Corregirlo y volver a publicar. Revisar con `Select-String -Path .env -Pattern "API_URL"`. |
| `git pull` se cancela por `package-lock.json` | `git checkout -- package-lock.json` y repetir el `git pull`. |
| `Missing script: "deploy"` | La terminal está en otra carpeta; entrar a `Cuotero-frontend`. |
| No aparece lo nuevo después de publicar | Ctrl+Shift+R en el navegador; en el celular, cerrar y abrir la app. |

## Privacidad

Sin datos ni fotos reales de clientes en el repositorio: las capturas y pruebas usan clientes inventados.
Sin secretos: solo variables `NUXT_PUBLIC_*`, que son públicas.
