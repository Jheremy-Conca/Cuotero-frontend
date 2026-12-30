<script setup>
import { CalendarCheck, Users, ClipboardList, Plus, Package, CloudOff, RefreshCw, LogOut } from '@lucide/vue';

const route = useRoute();
const { salir } = useSesion();
const { pendientes, fallidos, enLinea, procesar, refrescar, descartar } = useCola();
const aviso = useAviso();
vigilarHoy();

// Cerrar sesión pide confirmar (el botón está junto a "por enviar"). La cola no se borra.
const confirmarSalida = ref(false);

const tabs = [
  { to: '/', label: 'Cobrar', icono: CalendarCheck, activo: (p) => p === '/' },
  { to: '/clientes', label: 'Clientes', icono: Users, activo: (p) => p.startsWith('/clientes') },
  { to: '/pedidos', label: 'Pedidos', icono: ClipboardList, activo: (p) => p === '/pedidos' || /^\/pedidos\/\d/.test(p) },
  { to: '/pedidos/nuevo', label: 'Nuevo', icono: Plus, activo: (p) => p.startsWith('/pedidos/nuevo') || p.startsWith('/migrar') },
  { to: '/productos', label: 'Productos', icono: Package, activo: (p) => p.startsWith('/productos') },
];

let enviando = false;
async function enviarPendientes() {
  if (enviando) return;
  enviando = true;
  const r = await procesar().finally(() => (enviando = false));
  if (r?.enviados) aviso.ok(`Se enviaron ${r.enviados} registro(s) guardados sin señal.`);
  if (r?.fallidos) aviso.error('Algún registro guardado sin señal fue rechazado. Revísalo arriba.');
}

let intervalo;
onMounted(() => {
  enLinea.value = navigator.onLine;
  refrescar();
  enviarPendientes();
  window.addEventListener('online', () => {
    enLinea.value = true;
    enviarPendientes();
  });
  window.addEventListener('offline', () => (enLinea.value = false));
  intervalo = setInterval(enviarPendientes, 30_000);
});
onBeforeUnmount(() => clearInterval(intervalo));
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-lg flex-col">
    <header class="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-primary px-4 text-primary-foreground">
      <NuxtLink to="/" class="text-lg font-bold tracking-tight">Cuotero</NuxtLink>
      <span v-if="!enLinea" class="ml-2 flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-xs">
        <CloudOff class="size-3.5" /> Sin señal
      </span>
      <button
        v-if="pendientes.length"
        class="ml-2 flex items-center gap-1 rounded-full bg-warning px-2 py-0.5 text-xs font-semibold"
        @click="enviarPendientes"
      >
        <RefreshCw class="size-3.5" /> {{ pendientes.length }} por enviar
      </button>
      <button class="ml-auto rounded-full p-2 hover:bg-white/10" aria-label="Cerrar sesión" @click="confirmarSalida = true">
        <LogOut class="size-5" />
      </button>
    </header>

    <div v-if="fallidos.length" class="space-y-2 px-4 pt-3">
      <Alert v-for="f in fallidos" :key="f.id" variant="destructive">
        <AlertTitle>No se guardó: {{ f.descripcion || f.ruta }}</AlertTitle>
        <AlertDescription>
          <p>{{ f.error }}</p>
          <button class="mt-1 font-semibold underline" @click="descartar(f.id)">Entendido</button>
        </AlertDescription>
      </Alert>
    </div>

    <Sheet v-model:open="confirmarSalida">
      <SheetContent>
        <SheetHeader>
          <SheetTitle>¿Cerrar sesión?</SheetTitle>
          <SheetDescription v-if="pendientes.length">
            Tienes {{ pendientes.length }} registro(s) guardados sin señal. No se borran: se enviarán cuando vuelvas a entrar.
          </SheetDescription>
          <SheetDescription v-else>Tendrás que escribir tu correo y contraseña para volver a entrar.</SheetDescription>
        </SheetHeader>
        <div class="grid gap-2 px-4 pb-4">
          <Button size="xl" variant="destructive" @click="(confirmarSalida = false), salir()">Cerrar sesión</Button>
          <Button size="xl" variant="outline" @click="confirmarSalida = false">Seguir aquí</Button>
        </div>
      </SheetContent>
    </Sheet>

    <main class="flex-1 px-4 pt-4 pb-28">
      <slot />
    </main>

    <!-- Mientras se escribe, la barra se esconde para no tapar la casilla -->
    <nav class="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-lg border-t bg-card [.teclado-abierto_&]:hidden">
      <NuxtLink
        v-for="t in tabs"
        :key="t.to"
        :to="t.to"
        class="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium"
        :class="t.activo(route.path) ? 'text-primary' : 'text-muted-foreground'"
      >
        <component :is="t.icono" class="size-6" />
        {{ t.label }}
      </NuxtLink>
    </nav>
  </div>
</template>
