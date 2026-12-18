# cuotero-web

PWA móvil de Cuotero (Nuxt 4 + shadcn-vue + Tailwind + Supabase Auth), desplegada en Cloudflare Pages.

## Desarrollo

```bash
npm install
cp .env.example .env    # URL de la API y de Supabase
npm run dev             # http://localhost:3000
npm test
```

La API (`cuotero-api`) debe permitir el origen del frontend en `WEB_ORIGIN`.

## Despliegue (Cloudflare Pages)

```bash
NUXT_PUBLIC_API_URL=https://cuotero-api.<cuenta>.workers.dev \
NUXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co \
NUXT_PUBLIC_SUPABASE_ANON_KEY=<anon key> \
npm run deploy
```

O conectar el repo en Cloudflare Pages: comando `npm run build`, carpeta `dist`, y las tres variables `NUXT_PUBLIC_*`
en el proyecto (se leen al construir). La anon key es pública por diseño: las tablas tienen RLS sin acceso para `anon`.

## Pantallas

Cobranza de hoy (atrasados / toca hoy / promesas, filtro por zona) · registrar pago · registrar seguimiento ·
clientes y su deuda · pedido como la tarjeta de papel (fecha · cuota · saldo), seguimientos y foto ·
nuevo pedido · migrar tarjeta con foto, saldo actual y próximo cobro.

Sin señal: muestra la última información guardada y los pagos/seguimientos quedan en cola hasta que vuelva la conexión.
