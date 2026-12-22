# cuotero-web

PWA móvil de **Cuotero**, el sistema de cobranza de ventas a cuotas de Comercial "Flores" (Carabayllo).
Nuxt 4 (SPA, JavaScript) + shadcn-vue + Tailwind v4 + Supabase Auth, publicada en Cloudflare Pages.

Pensada para usarse de pie, en la calle, con una mano y con mala señal. La API está en `cuotero-api`.

## Pantallas

- **Cobranza de hoy** (`/`): atrasados, toca hoy, promesas para hoy y próximas promesas; filtro por zona y por aviso
  (no respondió, no pudo, sin fecha). Registrar un pago en 3 toques; registrar seguimiento o promesa.
- **Clientes** (`/clientes`): búsqueda, deuda de cada uno y botón **Descargar Excel** al final de la lista.
- **Cliente** (`/clientes/:id`): datos, pedidos y deuda total.
- **Pedido** (`/pedidos/:id`): como la tarjeta de papel (fecha · cuota · saldo), historial de pagos y productos agregados,
  seguimientos, foto de la tarjeta y **Agregar producto**.
- **Nuevo pedido** (`/pedidos/nuevo`): lista de productos del catálogo o texto libre; el total sigue a la suma.
- **Migrar tarjeta** (`/migrar`): pasar una tarjeta de papel con foto, saldo actual y próximo cobro.
- **Productos** (`/productos`): registro del catálogo (nombre, categoría, archivar). Sin precio ni stock.

Sin señal: muestra la última información guardada y los pagos/seguimientos quedan en cola hasta que vuelva la conexión.

## Respaldo en Excel

"Descargar Excel" (al final de `/clientes`) pide los datos frescos a `GET /respaldo` y arma el `.xlsx` en el celular,
sin servidor. Se abre en la hoja **Clientes** (control por cliente: qué debe, compró, ya pagó, debe, cuota, último pago,
próximo cobro, días de atraso) y trae también Resumen, Pedidos, Pagos, Agregados, Seguimientos y Productos.
Encabezados con filtros, deuda resaltada en rojo y lo pagado en verde. Conviene descargarlo cada semana y guardarlo.

## Desarrollo

```bash
npm install
cp .env.example .env    # URL de la API y de Supabase
npm run dev             # http://localhost:3000
npm test
```

La API (`cuotero-api`) debe permitir el origen del frontend en `WEB_ORIGIN`.

## Despliegue (Cloudflare Pages)

Las variables `NUXT_PUBLIC_*` se leen **al construir** y quedan dentro de la web publicada. Para publicar desde tu
computadora, el `.env` debe tener la API de producción (no `localhost`):

```bash
NUXT_PUBLIC_API_URL=https://cuotero-api.<cuenta>.workers.dev
NUXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

```bash
npm run deploy
```

O conectar el repo en Cloudflare Pages: comando `npm run build`, carpeta `dist`, y las tres variables `NUXT_PUBLIC_*`
en el proyecto. La anon key es pública por diseño: las tablas tienen RLS sin acceso para `anon`.

## Publicar una actualización

Después de unir un PR en GitHub (en Windows, PowerShell dentro de la carpeta `Cuotero-frontend`):

```bash
git pull
npm install   # solo si cambió package.json
npm run deploy
```

Luego, en el navegador, **Ctrl+Shift+R** (en el celular, cerrar y volver a abrir la app) para cargar la versión nueva.

Problemas comunes:

- **"Sin conexión" y errores a `localhost:8787`**: el `.env` tenía `NUXT_PUBLIC_API_URL=http://localhost:8787` al
  construir. Corregirlo y volver a publicar. Para revisarlo: `Select-String -Path .env -Pattern "API_URL"`.
- **`git pull` se cancela por `package-lock.json`**: `git checkout -- package-lock.json` y repetir el `git pull`.
- **`Missing script: "deploy"`**: la terminal está en otra carpeta; entrar a `Cuotero-frontend`.
