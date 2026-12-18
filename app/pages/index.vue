<script setup>
import { PartyPopper, RefreshCw } from '@lucide/vue';

// Cobranza de hoy: atrasados, toca hoy y promesas para hoy (agrupados por cliente)
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos('/cobranza/hoy');
const zona = ref('');

const zonas = computed(() => {
  if (!datos.value) return [];
  const todas = [...datos.value.atrasados, ...datos.value.tocaHoy, ...datos.value.promesasHoy].map((g) => g.cliente.zona || 'Sin zona');
  return [...new Set(todas)].sort();
});
const filtrar = (lista) => (zona.value ? lista.filter((g) => (g.cliente.zona || 'Sin zona') === zona.value) : lista);

const secciones = computed(() => {
  if (!datos.value) return [];
  return [
    { clave: 'atrasado', titulo: 'Atrasados', color: 'text-destructive', grupos: filtrar(datos.value.atrasados) },
    { clave: 'hoy', titulo: 'Toca hoy', color: 'text-primary', grupos: filtrar(datos.value.tocaHoy) },
    { clave: 'promesa', titulo: 'Promesas para hoy', color: 'text-warning', grupos: filtrar(datos.value.promesasHoy) },
  ];
});
// Una sección a la vez (pestañas con los contadores) y paginada: la lista no crece sin fin
const POR_PAGINA = 5;
const seccion = ref('');
const pagina = ref(1);
const activa = computed(() => {
  const s = secciones.value;
  return s.find((x) => x.clave === seccion.value && x.grupos.length) ?? s.find((x) => x.grupos.length) ?? null;
});
const visibles = computed(() => activa.value?.grupos.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA) ?? []);
watch([zona, () => activa.value?.clave], () => (pagina.value = 1));
// Si al registrar un pago la página queda vacía, volver a la anterior
watch(visibles, (v) => {
  if (!v.length && pagina.value > 1) pagina.value -= 1;
});
watch(pagina, () => document.getElementById('lista-cobranza')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

const total = computed(() => secciones.value.reduce((acc, s) => acc + s.grupos.reduce((a, g) => a + g.totalSugerido, 0), 0));
const vacio = computed(() => datos.value && secciones.value.every((s) => !s.grupos.length));

const pedido = ref(null);
const abrirPago = ref(false);
const abrirSeg = ref(false);
function pagar(p) {
  pedido.value = p;
  abrirPago.value = true;
}
function seguimiento(p) {
  pedido.value = p;
  abrirSeg.value = true;
}
</script>

<template>
  <div>
    <div class="mb-3 flex items-end justify-between">
      <div>
        <p class="text-sm text-muted-foreground">{{ fechaLarga(datos?.fecha ?? hoyLima()) }}</p>
        <h1 class="text-2xl font-bold">Cobranza de hoy</h1>
      </div>
      <Button variant="ghost" size="icon" aria-label="Actualizar" :disabled="cargando" @click="recargar">
        <RefreshCw class="size-5" :class="cargando && 'animate-spin'" />
      </Button>
    </div>

    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!datos" @reintentar="recargar" />

    <div v-if="!datos && cargando" class="space-y-3">
      <Skeleton class="h-16 w-full" />
      <Skeleton class="h-36 w-full" />
      <Skeleton class="h-36 w-full" />
    </div>

    <template v-else-if="datos">
      <div class="mb-3 grid grid-cols-3 gap-2 text-center" role="tablist" aria-label="Secciones de la cobranza">
        <button
          v-for="s in secciones"
          :key="s.clave"
          type="button"
          role="tab"
          :aria-selected="activa?.clave === s.clave"
          :disabled="!s.grupos.length"
          class="rounded-xl border bg-card py-2 transition-colors disabled:opacity-60"
          :class="activa?.clave === s.clave && 'border-primary ring-2 ring-primary/30'"
          @click="seccion = s.clave"
        >
          <p class="text-2xl font-bold" :class="s.color">{{ s.grupos.length }}</p>
          <p class="text-xs text-muted-foreground">{{ s.titulo }}</p>
        </button>
      </div>
      <p v-if="total > 0" class="mb-3 text-sm text-muted-foreground">Sugerido por cobrar: <strong class="text-foreground">{{ soles(total) }}</strong></p>

      <div v-if="zonas.length > 1" class="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Button size="sm" :variant="zona === '' ? 'default' : 'outline'" class="rounded-full" @click="zona = ''">Todas</Button>
        <Button v-for="z in zonas" :key="z" size="sm" :variant="zona === z ? 'default' : 'outline'" class="rounded-full" @click="zona = z">{{ z }}</Button>
      </div>

      <EstadoVacio v-if="vacio" :icono="PartyPopper" titulo="No tienes cobros para hoy" :texto="zona ? 'Prueba con otra zona.' : 'Nadie está atrasado ni le toca pagar hoy.'" />

      <section v-if="activa" id="lista-cobranza" class="mb-6 scroll-mt-16" role="tabpanel">
        <h2 class="mb-2 flex items-center gap-2 text-lg font-bold" :class="activa.color">
          {{ activa.titulo }} <Badge variant="secondary">{{ activa.grupos.length }}</Badge>
        </h2>
        <div class="space-y-3">
          <FilaCobranza v-for="g in visibles" :key="g.cliente.id" :grupo="g" :tipo="activa.clave" @pagar="pagar" @seguimiento="seguimiento" />
        </div>
        <Paginador v-model="pagina" :total="activa.grupos.length" :por-pagina="POR_PAGINA" />
      </section>
    </template>

    <SheetPago v-model:open="abrirPago" :pedido="pedido" @registrado="recargar" />
    <SheetSeguimiento v-model:open="abrirSeg" :pedido="pedido" @registrado="recargar" />
  </div>
</template>
