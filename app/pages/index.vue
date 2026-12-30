<script setup>
import { PartyPopper, RefreshCw, SlidersHorizontal, X } from '@lucide/vue';

// Cobranza de hoy: atrasados, toca hoy, promesas para hoy y próximas promesas (agrupados por cliente)
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos('/cobranza/hoy');
const zona = ref('');
const lista = (k) => datos.value?.[k] ?? []; // ?? []: copias guardadas de antes no traen proximasPromesas

const zonas = computed(() => {
  if (!datos.value) return [];
  const todas = ['atrasados', 'tocaHoy', 'promesasHoy', 'proximasPromesas'].flatMap(lista).map((g) => g.cliente.zona || 'Sin zona');
  return [...new Set(todas)].sort();
});
const filtrar = (grupos) => (zona.value ? grupos.filter((g) => (g.cliente.zona || 'Sin zona') === zona.value) : grupos);

const secciones = computed(() => {
  if (!datos.value) return [];
  return [
    { clave: 'atrasado', titulo: 'Atrasados', corto: 'Atrasados', ayuda: 'Ya les tocaba pagar y todavía no pagan.', color: 'text-destructive', grupos: filtrar(lista('atrasados')) },
    { clave: 'hoy', titulo: 'Les toca hoy', corto: 'Toca hoy', ayuda: 'Hoy es su día de pago.', color: 'text-primary', grupos: filtrar(lista('tocaHoy')) },
    { clave: 'promesa', titulo: 'Prometieron pagar hoy', corto: 'Prometió hoy', ayuda: 'Dijeron que hoy pagarían.', color: 'text-warning', grupos: filtrar(lista('promesasHoy')) },
    { clave: 'proxima', titulo: 'Prometieron pagar después', corto: 'Prometió después', ayuda: 'Dijeron que pagarán más adelante. El día que dijeron aparecerán en "Prometió hoy".', color: 'text-sky-700', grupos: filtrar(lista('proximasPromesas')) },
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

// Filtro por el último aviso que sigue en pie (lo calcula la API: pedido.aviso)
const AVISOS = [
  { valor: 'NO_RESPONDIO', texto: 'No respondió' },
  { valor: 'SIN_FECHA', texto: 'No pudo pagar, sin fecha' },
  { valor: 'PROMESA_INCUMPLIDA', texto: 'Promesa incumplida' },
  { valor: 'NINGUNO', texto: 'Sin visitas anotadas' },
];
const aviso = ref('');
const tieneAviso = (g, a) => (a === 'NINGUNO' ? g.pedidos.every((p) => !p.aviso) : g.pedidos.some((p) => p.aviso === a));
const conFiltroAviso = computed(() => activa.value && activa.value.clave !== 'proxima');
const avisos = computed(() =>
  conFiltroAviso.value ? AVISOS.map((x) => ({ ...x, n: activa.value.grupos.filter((g) => tieneAviso(g, x.valor)).length })) : [],
);
const filtrados = computed(() => {
  if (!activa.value) return [];
  return conFiltroAviso.value && aviso.value ? activa.value.grupos.filter((g) => tieneAviso(g, aviso.value)) : activa.value.grupos;
});
const visibles = computed(() => filtrados.value.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA));
watch([zona, aviso, () => activa.value?.clave], () => (pagina.value = 1));
// Si al registrar un pago la página queda vacía, volver a la anterior
watch(visibles, (v) => {
  if (!v.length && pagina.value > 1) pagina.value -= 1;
});
watch(pagina, () => document.getElementById('lista-cobranza')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

// Lo que se cobra hoy (las próximas promesas no cuentan)
const deHoy = computed(() => secciones.value.filter((s) => s.clave !== 'proxima'));
const total = computed(() => deHoy.value.reduce((acc, s) => acc + s.grupos.reduce((a, g) => a + g.totalSugerido, 0), 0));
const vacio = computed(() => datos.value && deHoy.value.every((s) => !s.grupos.length));

// Filtros (zona y qué pasó la última vez) guardados en una hoja: en pantalla solo el botón y lo elegido
const verFiltros = ref(false);
const textoAviso = computed(() => AVISOS.find((x) => x.valor === aviso.value)?.texto ?? '');
const hayFiltros = computed(() => zonas.value.length > 1 || conFiltroAviso.value);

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
      <p class="mb-2 text-sm text-muted-foreground">Toca un cuadro para ver esa lista.</p>
      <div class="mb-3 grid grid-cols-4 gap-1.5 text-center" role="tablist" aria-label="Secciones de la cobranza">
        <button
          v-for="s in secciones"
          :key="s.clave"
          type="button"
          role="tab"
          :aria-selected="activa?.clave === s.clave"
          :disabled="!s.grupos.length"
          class="flex flex-col items-center justify-start rounded-xl border bg-card px-1 py-2 transition-colors disabled:opacity-60"
          :class="activa?.clave === s.clave && 'border-primary ring-2 ring-primary/30'"
          @click="seccion = s.clave"
        >
          <span class="text-2xl leading-tight font-bold" :class="s.color">{{ s.grupos.length }}</span>
          <span class="text-xs leading-tight text-muted-foreground">{{ s.corto }}</span>
        </button>
      </div>
      <p v-if="total > 0" class="mb-3 text-sm text-muted-foreground">Si todos pagan, hoy cobras <strong class="text-foreground">{{ soles(total) }}</strong></p>

      <div v-if="hayFiltros" class="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" @click="verFiltros = true"><SlidersHorizontal /> Filtrar</Button>
        <Button v-if="zona" variant="secondary" size="sm" class="rounded-full" :aria-label="`Quitar filtro ${zona}`" @click="zona = ''">{{ zona }} <X /></Button>
        <Button v-if="aviso && conFiltroAviso" variant="secondary" size="sm" class="rounded-full" :aria-label="`Quitar filtro ${textoAviso}`" @click="aviso = ''">{{ textoAviso }} <X /></Button>
      </div>

      <EstadoVacio v-if="vacio" :icono="PartyPopper" titulo="No tienes cobros para hoy" :texto="zona ? 'Prueba con otra zona.' : 'Nadie está atrasado ni le toca pagar hoy.'" />

      <section v-if="activa" id="lista-cobranza" class="mb-6 scroll-mt-16" role="tabpanel">
        <h2 class="mb-2 flex items-center gap-2 text-lg font-bold" :class="activa.color">
          {{ activa.titulo }} <Badge variant="secondary">{{ activa.grupos.length }}</Badge>
        </h2>
        <p class="mb-3 text-sm text-muted-foreground">{{ activa.ayuda }}</p>

        <EstadoVacio v-if="!filtrados.length" titulo="Nadie con ese aviso aquí" texto="Prueba con otro filtro o elige Todos." />
        <div class="space-y-3">
          <FilaCobranza v-for="g in visibles" :key="g.cliente.id" :grupo="g" :tipo="activa.clave" @pagar="pagar" @seguimiento="seguimiento" />
        </div>
        <Paginador v-model="pagina" :total="filtrados.length" :por-pagina="POR_PAGINA" />
      </section>
    </template>

    <Sheet v-model:open="verFiltros">
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filtrar</SheetTitle>
          <SheetDescription>Elige y toca "Ver lista".</SheetDescription>
        </SheetHeader>
        <div class="space-y-5 px-4 pb-4">
          <div v-if="zonas.length > 1" class="space-y-2">
            <p class="font-semibold">Zona</p>
            <div class="grid grid-cols-2 gap-2">
              <Button size="lg" :variant="zona === '' ? 'default' : 'outline'" @click="zona = ''">Todas</Button>
              <Button v-for="z in zonas" :key="z" size="lg" :variant="zona === z ? 'default' : 'outline'" class="whitespace-normal" @click="zona = z">{{ z }}</Button>
            </div>
          </div>
          <div v-if="conFiltroAviso" class="space-y-2">
            <p class="font-semibold">¿Qué pasó la última vez?</p>
            <div class="grid gap-2">
              <Button size="lg" :variant="aviso === '' ? 'default' : 'outline'" class="justify-between" @click="aviso = ''">Todos</Button>
              <Button
                v-for="x in avisos"
                :key="x.valor"
                size="lg"
                :variant="aviso === x.valor ? 'default' : 'outline'"
                class="justify-between"
                :disabled="!x.n && aviso !== x.valor"
                @click="aviso = x.valor"
              >
                {{ x.texto }} <span class="opacity-70">{{ x.n }}</span>
              </Button>
            </div>
          </div>
          <Button size="xl" class="w-full" @click="verFiltros = false">Ver lista ({{ filtrados.length }})</Button>
        </div>
      </SheetContent>
    </Sheet>

    <SheetPago v-model:open="abrirPago" :pedido="pedido" @registrado="recargar" />
    <SheetSeguimiento v-model:open="abrirSeg" :pedido="pedido" @registrado="recargar" />
  </div>
</template>
