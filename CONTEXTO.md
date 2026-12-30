# cuotero-web

Frontend de **Cuotero**: PWA móvil para cobrar ventas a cuotas (Comercial "Flores", Carabayllo).
Un solo usuario (el dueño), usada de pie, en la calle, con una mano y con mala señal.
Textos en español (Perú). Soles con formato `S/ 1,450.00`. Fechas `YYYY-MM-DD`; "hoy" = `hoyLima()`.

## Stack
- Nuxt 4 en modo SPA (`ssr: false`) + **JavaScript** (no TypeScript: `<script setup>` sin `lang="ts"`).
- shadcn-vue (estilo new-york) en `app/components/ui/`, convertido a JS a mano (el registro no se usa desde aquí).
  Para agregar uno: copiar de shadcn-vue, quitar tipos, props con `defineProps({...})`.
- Tailwind v4 (`app/assets/css/main.css`), reka-ui, `@lucide/vue`.
- Supabase Auth (email + contraseña) en el navegador; la API recibe el access token.
- PWA con `@vite-pwa/nuxt` (service worker solo en build). Cloudflare Pages: preset `cloudflare_pages_static`.

## Comandos
- `npm run dev` — http://localhost:3000 (necesita la API en `NUXT_PUBLIC_API_URL`).
- `npm test` — pruebas de utilidades puras con `node --test` (formato, cliente de API/cola offline).
- `npm run build` — `nuxt generate` → `dist/` (SPA estática con service worker).
  - Los archivos van en `/_app/` (no `/_nuxt/`) y se publica `404.html` (la misma app): así Cloudflare Pages
    responde **404** cuando falta un archivo, en vez de la página con 200. Antes, si alguien abría la app justo al
    publicar, el navegador y la PWA guardaban esa página como si fuera el archivo (con `immutable` por un año) y la
    app quedaba rota con "Failed to fetch dynamically imported module" aunque se recargara. `_headers` se reescribe
    a `max-age=0, must-revalidate`. No volver a borrar `404.html` ni a poner `immutable`.
- `npm run preview` — sirve `dist/` con wrangler (prueba real de la PWA).
- `npm run deploy` — build + `wrangler pages deploy`.

## Estructura
- `app/utils/formato.js` — soles, fechas, patrón de cobro (puro, probado).
- `app/utils/clienteApi.js` — fetch con token, caché de GET y **cola** de registros sin señal (puro, probado).
  La cola tiene candado: nunca enviar dos veces a la vez (duplicaría pagos).
  Cada registro que se puede encolar (POST con `encolar`) lleva `clave` única: reintentos y envíos desde la cola usan la misma,
  y la API no lo guarda dos veces. `limpiarCache()` (cerrar sesión) borra solo las copias de GET, nunca la cola ni los rechazados.
- Pagos en cola se ven en la fila de cobranza y en la ficha ("por enviar") y se descuentan del saldo (`useCola().deVenta`).
- "Hoy" en pantallas: `useHoy()` (ref; el layout llama `vigilarHoy()` y lo actualiza al volver a la app y cada minuto). No guardar
  `hoyLima()` en una constante de componente. `useDatos` recarga al cambiar el día, al volver a la app tras 1 min y cuando la cola envía algo.
- `app/plugins/supabase.client.js` — `$supabase` y `$api`.
- `app/composables/` — `useDatos` (GET con copia guardada), `useRegistrar` (POST con cola), `useCola`, `useSesion`, `useFoto`, `useAviso`.
- `app/utils/lineas.js` — líneas de un pedido (producto del catálogo o texto libre): total, errores, `detalles` para la API (puro, probado).
- `app/utils/historial.js` — historial del pedido: pagos y productos agregados mezclados, el más reciente primero (puro, probado).
- `app/utils/excel.js` — arma un .xlsx en el navegador (zip con `fflate`; fechas y montos con formato) (puro, probado).
  Diseño: encabezado verde de la app con filtros, filas alternas, bordes suaves; resaltes por columna o celda
  (`debe` ámbar/rojo, `pagado` verde, `alerta` rojo si > 0); `fijarColumnas`, `color` de pestaña y `activa` (hoja que abre).
  `app/utils/respaldo.js` — hojas del respaldo a partir de `GET /respaldo`. Botón `BotonRespaldo` al final de `/clientes`. Debajo, `CopiasSeguridad` (`GET/POST /copias`, `GET /copias/:nombre`): última copia automática, aviso si tiene más de 2 días, descargar anteriores como Excel (`GET /copias/:nombre/respaldo` → `descargarExcelRespaldo`, mismo generador que `BotonRespaldo`) o como archivo para restaurar, o hacer una ahora (no se cachea)
  ("Descargar Excel"): pide datos frescos (sin caché) y carga el generador solo al tocarlo.
  La hoja "Clientes" es el control por cliente: qué debe, compró, ya pagó, debe, cuota, último pago, próximo cobro, atraso.
- Pantallas: `/` cobranza de hoy, `/clientes`, `/clientes/:id`, `/pedidos` (todos, con filtros), `/pedidos/:id`, `/pedidos/nuevo`, `/migrar`, `/productos` (registro de productos), `/login`.
- Pedido nuevo = lista de productos (`LineasPedido` + `BuscadorProducto`); el precio total es **siempre** la suma (no se escribe;
  para cambiarlo se cambia el precio de cada producto). "Inicial" = lo que dejó hoy; "Precio al contado" es solo referencia.
  Antes de guardar se ve la cuenta: precio − inicial = debe, cuota y número aproximado de cuotas (`app/utils/cuenta.js`).
- Editar pedido: con productos, el total sigue a la suma; se puede corregir la inicial. Ficha del pedido: bloque **Cuenta**
  (precio + agregados − inicial − pagado = debe) con `cuentaPedido`.
  Migrar tarjeta sigue con artículo en texto libre. Productos: solo registro (nombre, categoría, archivar); **sin precio**: el precio varía por cliente y se escribe en cada pedido. **Sin control de stock** por decisión del dueño: no mostrar cantidades ni "almacén/a pedido".
- "Agregar producto" en la ficha del pedido (`SheetAgregarProducto`): el cliente se lleva otro producto y se suma al mismo pedido.
  Sube el saldo (lo calcula la API), puede subir la cuota; aparece en el historial de pagos como "+ S/ X · Se agregó: …" y se quita
  tocándolo (`SheetAgregado`). El `articulo` de la API ya incluye lo agregado; para editar se usa `articuloBase`.

## Reglas de UI
- Registrar un pago: ≤ 3 toques sin contar el monto ("Pagó" → "Registrar S/ X"); luego una confirmación grande
  ("Pago registrado · ahora debe S/ X" o "guardado sin señal") con "Listo".
- **Teclado (se usa en celular)**: ninguna hoja pone el cursor en una casilla al abrirse (`SheetContent` evita el autofoco
  para todas). `plugins/teclado.client.js` mide el teclado con `visualViewport`: las hojas suben encima (`--teclado`,
  `--vv-alto`), la casilla enfocada se centra y la barra de abajo se esconde (`html.teclado-abierto`). El viewport usa
  `interactive-widget=resizes-content`. No usar `autofocus`.
- Letra base 17 px y gris oscuro (`--muted-foreground`) para leer al sol. En Cobrar, zona y "qué pasó" van en la hoja
  "Filtrar" (en pantalla solo lo elegido, con ✕). Nuevo pedido: contado, fechas y notas plegados en "Más opciones".
  Ficha del pedido: "Agregar producto" y "Corregir datos" abajo, en "Otras acciones".
- `app/error.vue`: pantalla de error propia en español ("Volver a cargar" / "Ir a Cobrar"), sin detalle técnico.
  Reemplaza la de Nuxt (negra, en inglés). Nuxt ya recarga solo una vez si falta un pedazo tras publicar.
- Botones grandes (`size="lg"`/`"xl"`), listas simples, sin tablas anchas. Probar en 320×568.
- **Lo usa alguien que no usa mucho la tecnología**: palabras de todos los días, no jerga. "Debe / Le falta pagar /
  Quedará debiendo" (no "saldo"), "Paga los miércoles" (`textoPago`, no "COB" ni "c/mes"), "Le toca pagar", "Visitas sin pago"
  (no "seguimientos"). Cada lista dice en una línea qué muestra; los filtros son cuadros grandes con número.
- `/pedidos`: cuadros Deben · Atrasados · Al día · Pagados · Recogidos · Todos + búsqueda (sin tildes), con `GET /ventas`.
  Filtro y búsqueda en la URL (`?ver=&q=`) para que al volver de un pedido sigan igual.
- Estados vacíos y de error claros en español. Sin señal: mostrar lo guardado y encolar pagos/seguimientos.
- Nunca calcular saldos en el frontend como dato oficial: los da la API (solo previsualizar "saldo después").
- **NO implementar**: alerta de 3 cuotas, WhatsApp, recibos, roles/multiusuario, mínimo de días entre cobros, intereses.
- **Saldo para el cliente** (pedido por el dueño, dic 2026): no es un recibo por pago ni un envío por WhatsApp.
  En la ficha del pedido, "Mandar su saldo al cliente" arma en el celular una imagen PNG (`utils/tarjetaCliente.js` →
  `utils/imagenTarjeta.js`, canvas sin librerías) como la tarjeta de papel: negocio, cliente, producto, "Debe hoy",
  cuenta y pagos (fecha · pagó · le falta, últimos 12). La persona la comparte con el menú del teléfono o la guarda.
  No lleva notas, visitas, promesas, precio al contado ni días de atraso. Desactivado sin señal o con pagos por enviar.
- **Sin "Solo para este pedido"** (pedido por el dueño, dic 2026): al armar un pedido o agregar un producto solo se
  elige del catálogo o se usa "Agregar al catálogo". La opción de texto libre confundía y se tocaba por error.
  Los pedidos viejos que ya tienen un producto escrito a mano se siguen viendo y editando igual.
- Sin datos ni fotos reales en el repo. Sin secretos (solo `NUXT_PUBLIC_*`, que son públicos).
