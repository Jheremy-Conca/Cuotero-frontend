<script setup>
import { Phone, MapPin, Pencil, Plus, ChevronRight, ArrowLeft } from '@lucide/vue';

const route = useRoute();
const { datos: cli, cargando, error, desdeCache, guardadoEn, recargar } = useDatos(() => `/clientes/${route.params.id}`);
const editar = ref(false);
const hoy = useHoy();

const activos = computed(() => cli.value?.ventas.filter((v) => v.estado === 'ACTIVA') ?? []);
const cerrados = computed(() => cli.value?.ventas.filter((v) => v.estado !== 'ACTIVA') ?? []);

function textoCobro(v) {
  if (!v.proximoCobro) return '';
  if (v.categoria === 'atrasado') return textoAtraso(v.diasAtraso);
  const pref = v.origen === 'promesa' ? 'Prometió pagar' : 'Próximo cobro';
  return `${pref} ${fechaRelativa(v.proximoCobro, hoy.value)}`;
}
</script>

<template>
  <div>
    <NuxtLink to="/clientes" class="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft class="size-4" /> Clientes</NuxtLink>
    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!cli" @reintentar="recargar" />
    <Skeleton v-if="!cli && cargando" class="h-40 w-full" />

    <template v-if="cli">
      <div class="mb-4 flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h1 class="text-2xl font-bold">{{ cli.nombre }}</h1>
          <p v-if="cli.zona || cli.direccion" class="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
            <MapPin class="mt-0.5 size-4 shrink-0" />{{ [cli.direccion, cli.zona].filter(Boolean).join(' · ') }}
          </p>
          <a v-if="cli.telefono" :href="`tel:${cli.telefono}`" class="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">
            <Phone class="size-4" />{{ cli.telefono }}
          </a>
          <p v-if="cli.notas" class="mt-1 text-sm">{{ cli.notas }}</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Editar cliente" @click="editar = true"><Pencil /></Button>
      </div>

      <!-- La deuda sale de los pedidos activos: sin pedidos no hay nada que mostrar -->
      <Card v-if="activos.length" class="mb-4 gap-1 bg-primary py-4 text-primary-foreground">
        <CardContent>
          <p class="text-sm opacity-80">Deuda total · {{ activos.length }} {{ activos.length === 1 ? 'pedido' : 'pedidos' }}</p>
          <p class="text-3xl font-bold">{{ soles(cli.deudaTotal) }}</p>
        </CardContent>
      </Card>

      <div class="mb-2 flex items-center justify-between">
        <h2 class="text-lg font-bold">Pedidos activos</h2>
        <Button size="sm" variant="secondary" as-child>
          <NuxtLink :to="`/pedidos/nuevo?clienteId=${cli.id}`"><Plus /> Pedido</NuxtLink>
        </Button>
      </div>
      <EstadoVacio
        v-if="!activos.length"
        titulo="Sin pedidos activos"
        :texto="cerrados.length ? 'No debe nada. Crea un pedido si vuelve a comprar.' : 'Todavía no tiene pedidos. Crea su primer pedido.'"
        class="mb-4"
      />
      <div class="mb-6 space-y-2">
        <NuxtLink v-for="v in activos" :key="v.id" :to="`/pedidos/${v.id}`" class="flex items-center gap-3 rounded-xl border bg-card px-4 py-3">
          <div class="min-w-0 flex-1">
            <p class="font-medium">{{ v.articulo }}</p>
            <p class="text-sm text-muted-foreground">{{ textoPatron(v) }} · cuota {{ solesCorto(v.cuotaPactada) }}</p>
            <p class="text-sm" :class="v.categoria === 'atrasado' ? 'font-medium text-destructive' : 'text-muted-foreground'">{{ textoCobro(v) }}</p>
          </div>
          <div class="text-right">
            <p class="font-bold">{{ soles(v.saldo) }}</p>
            <p class="text-xs text-muted-foreground">saldo</p>
          </div>
          <ChevronRight class="size-4 text-muted-foreground" />
        </NuxtLink>
      </div>

      <template v-if="cerrados.length">
        <h2 class="mb-2 text-lg font-bold">Pagados y recogidos</h2>
        <div class="space-y-2">
          <NuxtLink v-for="v in cerrados" :key="v.id" :to="`/pedidos/${v.id}`" class="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 opacity-80">
            <div class="min-w-0 flex-1">
              <p class="font-medium">{{ v.articulo }}</p>
              <p class="text-sm text-muted-foreground">Vendido el {{ fechaTarjeta(v.fechaVenta) }}</p>
            </div>
            <Badge :variant="v.estado === 'PAGADA' ? 'default' : 'secondary'">{{ ESTADOS[v.estado] }}</Badge>
          </NuxtLink>
        </div>
      </template>

      <SheetCliente v-model:open="editar" :cliente="cli" @guardado="recargar" />
    </template>
  </div>
</template>
