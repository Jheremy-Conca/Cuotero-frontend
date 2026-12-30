<script setup>
import { ChevronRight, ClipboardList, Search } from '@lucide/vue';

// Todos los pedidos con filtros grandes y fáciles: los que deben, atrasados, al día, pagados y recogidos.
// El filtro y la búsqueda quedan en la dirección (?ver=...&q=...): al volver de un pedido siguen igual.
const route = useRoute();
const router = useRouter();
const hoy = useHoy();
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos('/ventas');

const FILTROS = [
  { clave: 'deben', texto: 'Deben', ayuda: 'Pedidos que todavía tienen deuda.', color: 'text-foreground', es: (v) => v.estado === 'ACTIVA' && v.saldo > 0 },
  { clave: 'atrasados', texto: 'Atrasados', ayuda: 'Ya les tocaba pagar y todavía no pagan.', color: 'text-destructive', es: (v) => v.estado === 'ACTIVA' && v.categoria === 'atrasado' },
  { clave: 'aldia', texto: 'Al día', ayuda: 'Deben, pero están pagando a tiempo.', color: 'text-primary', es: (v) => v.estado === 'ACTIVA' && v.saldo > 0 && v.categoria !== 'atrasado' },
  { clave: 'pagados', texto: 'Pagados', ayuda: 'Ya terminaron de pagar.', color: 'text-primary', es: (v) => v.estado === 'PAGADA' },
  { clave: 'recogidos', texto: 'Recogidos', ayuda: 'Se recogió la mercadería: ya no se cobran.', color: 'text-muted-foreground', es: (v) => v.estado === 'RECOGIDA' },
  { clave: 'todos', texto: 'Todos', ayuda: 'Todos los pedidos, de todos los estados.', color: 'text-foreground', es: () => true },
];

const ver = computed({
  get: () => (FILTROS.some((f) => f.clave === route.query.ver) ? route.query.ver : 'deben'),
  set: (v) => router.replace({ query: { ...route.query, ver: v } }),
});
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');
watch(q, (v) => router.replace({ query: { ...route.query, q: v.trim() || undefined } }));

const filtro = computed(() => FILTROS.find((f) => f.clave === ver.value));
const sinTildes = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const buscados = computed(() => {
  const t = sinTildes(q.value.trim());
  const todos = datos.value ?? [];
  if (!t) return todos;
  return todos.filter((v) => sinTildes(`${v.cliente?.nombre} ${v.articulo} ${v.cliente?.zona ?? ''}`).includes(t));
});
const cuantos = computed(() => Object.fromEntries(FILTROS.map((f) => [f.clave, buscados.value.filter(f.es).length])));

// Orden: primero los más atrasados, luego el próximo cobro más cercano; pagados y recogidos, los más recientes
const peso = (v) => (v.estado !== 'ACTIVA' ? 2 : v.categoria === 'atrasado' ? 0 : 1);
const lista = computed(() =>
  buscados.value.filter(filtro.value.es).sort((a, b) => {
    if (peso(a) !== peso(b)) return peso(a) - peso(b);
    if (peso(a) === 0) return b.diasAtraso - a.diasAtraso;
    if (peso(a) === 1) return (a.proximoCobro ?? '9999') < (b.proximoCobro ?? '9999') ? -1 : 1;
    return a.fechaVenta < b.fechaVenta ? 1 : -1;
  }),
);
const deudaLista = computed(() => Math.round(lista.value.filter((v) => v.estado === 'ACTIVA').reduce((a, v) => a + v.saldo, 0) * 100) / 100);

const POR_PAGINA = 15;
const pagina = ref(1);
watch([ver, q], () => (pagina.value = 1));
const visibles = computed(() => lista.value.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA));
watch(pagina, () => window.scrollTo({ top: 0, behavior: 'smooth' }));

function estado(v) {
  if (v.estado === 'PAGADA') return { texto: 'Ya pagó todo', clase: 'text-primary font-medium' };
  if (v.estado === 'RECOGIDA') return { texto: 'Se recogió la mercadería', clase: 'text-muted-foreground' };
  if (v.categoria === 'atrasado') return { texto: textoAtraso(v.diasAtraso), clase: 'text-destructive font-medium' };
  if (!v.proximoCobro) return { texto: '', clase: '' };
  const pref = v.origen === 'promesa' ? 'Prometió pagar' : 'Le toca pagar';
  return { texto: `${pref} ${fechaRelativa(v.proximoCobro, hoy.value)}`, clase: 'text-muted-foreground' };
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold">Pedidos</h1>
    <p class="mb-3 text-sm text-muted-foreground">Toca un cuadro para ver esos pedidos.</p>

    <div class="mb-3 grid grid-cols-3 gap-1.5 text-center" role="tablist" aria-label="Qué pedidos ver">
      <button
        v-for="f in FILTROS"
        :key="f.clave"
        type="button"
        role="tab"
        :aria-selected="ver === f.clave"
        class="flex flex-col items-center rounded-xl border bg-card px-1 py-2 transition-colors"
        :class="ver === f.clave && 'border-primary ring-2 ring-primary/30'"
        @click="ver = f.clave"
      >
        <span class="text-2xl leading-tight font-bold" :class="f.color">{{ datos ? cuantos[f.clave] : '–' }}</span>
        <span class="text-sm leading-tight text-muted-foreground">{{ f.texto }}</span>
      </button>
    </div>

    <div class="relative mb-3">
      <Search class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input v-model="q" type="search" placeholder="Buscar cliente o producto" class="pl-10" aria-label="Buscar pedido" />
    </div>

    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!datos" @reintentar="recargar" />

    <div v-if="!datos && cargando" class="space-y-2" aria-busy="true">
      <Skeleton v-for="i in 5" :key="i" class="h-20 w-full" />
    </div>

    <template v-else-if="datos">
      <div class="mb-3 rounded-xl bg-muted px-4 py-3">
        <p class="font-semibold">{{ filtro.texto }}: {{ lista.length }} {{ lista.length === 1 ? 'pedido' : 'pedidos' }}</p>
        <p class="text-sm text-muted-foreground">{{ filtro.ayuda }}</p>
        <p v-if="deudaLista > 0" class="mt-1 text-sm">Entre todos deben <strong>{{ soles(deudaLista) }}</strong></p>
      </div>

      <EstadoVacio
        v-if="!lista.length"
        :icono="ClipboardList"
        :titulo="q ? 'No hay pedidos con esa búsqueda' : 'No hay pedidos aquí'"
        :texto="q ? 'Revisa cómo lo escribiste o borra la búsqueda.' : 'Prueba tocando otro cuadro.'"
      />

      <ul v-else class="space-y-2">
        <li v-for="v in visibles" :key="v.id">
          <NuxtLink :to="`/pedidos/${v.id}`" class="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 active:bg-accent">
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">{{ v.cliente?.nombre }}</p>
              <p class="truncate text-sm">{{ v.articulo }}</p>
              <p class="text-sm" :class="estado(v).clase">{{ estado(v).texto }}</p>
            </div>
            <div class="shrink-0 text-right">
              <template v-if="v.estado === 'ACTIVA'">
                <p class="text-xs text-muted-foreground">Debe</p>
                <p class="font-bold">{{ soles(v.saldo) }}</p>
              </template>
              <Badge v-else :variant="v.estado === 'PAGADA' ? 'default' : 'secondary'">{{ ESTADOS[v.estado] }}</Badge>
            </div>
            <ChevronRight class="size-4 shrink-0 text-muted-foreground" />
          </NuxtLink>
        </li>
      </ul>

      <Paginador v-model="pagina" :total="lista.length" :por-pagina="POR_PAGINA" />
    </template>
  </div>
</template>
