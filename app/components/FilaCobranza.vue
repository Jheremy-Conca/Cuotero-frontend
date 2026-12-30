<script setup>
import { Phone, MapPin, ChevronRight, CloudUpload } from '@lucide/vue';

// Un cliente en la cobranza de hoy (puede tener varios pedidos)
const props = defineProps({ grupo: { type: Object, required: true }, tipo: { type: String, required: true } });
defineEmits(['pagar', 'seguimiento']);

const hoy = useHoy();
const { deVenta } = useCola();
// Pagos guardados sin señal: se muestran y se descuentan del saldo para no cobrar dos veces
const conPendiente = (p) => {
  const pend = deVenta(p.ventaId);
  return { ...p, pendiente: pend.pagado, saldo: Math.round((p.saldo - pend.pagado) * 100) / 100 };
};
const pedidos = computed(() => props.grupo.pedidos.map(conPendiente));
const fechaPromesa = computed(() => props.grupo.pedidos.map((p) => p.fechaObjetivo).sort()[0]);
const maxAtraso = computed(() => Math.max(...props.grupo.pedidos.map((p) => p.diasAtraso)));
const ultimo = computed(() =>
  props.grupo.pedidos.map((p) => p.ultimoSeguimiento).filter(Boolean).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0],
);
</script>

<template>
  <Card class="gap-3 py-3">
    <CardHeader class="flex items-start justify-between gap-2">
      <NuxtLink :to="`/clientes/${grupo.cliente.id}`" class="min-w-0 flex-1">
        <CardTitle class="flex items-center gap-1 text-base">
          <span class="break-words">{{ grupo.cliente.nombre }}</span>
          <ChevronRight class="size-4 shrink-0 text-muted-foreground" />
        </CardTitle>
        <p v-if="grupo.cliente.zona" class="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin class="size-3.5" />{{ grupo.cliente.zona }}
        </p>
      </NuxtLink>
      <div class="text-right">
        <p class="text-xs text-muted-foreground">Cobrar</p>
        <p class="text-lg leading-tight font-bold">{{ soles(grupo.totalSugerido) }}</p>
        <Badge v-if="tipo === 'atrasado'" variant="destructive" class="mt-1">{{ textoAtraso(maxAtraso) }}</Badge>
        <Badge v-else-if="tipo === 'promesa'" variant="warning" class="mt-1">Prometió hoy</Badge>
        <Badge v-else-if="tipo === 'proxima'" variant="outline" class="mt-1 border-sky-700 text-sky-700">Pagará {{ fechaRelativa(fechaPromesa, hoy) }}</Badge>
      </div>
    </CardHeader>

    <CardContent class="space-y-3">
      <p v-if="ultimo" class="text-sm text-muted-foreground">Última visita: {{ textoSeguimiento(ultimo) }}<span v-if="ultimo.nota"> · “{{ ultimo.nota }}”</span></p>

      <div v-for="p in pedidos" :key="p.ventaId" class="space-y-2" :class="grupo.pedidos.length > 1 && 'rounded-lg border p-2'">
        <NuxtLink :to="`/pedidos/${p.ventaId}`" class="block text-sm">
          <span class="font-medium">{{ p.articulo }}</span>
          <span class="block text-muted-foreground">Debe {{ soles(p.saldo) }} · cuota {{ solesCorto(p.cuotaPactada) }}</span>
          <span v-if="grupo.pedidos.length > 1 && p.diasAtraso" class="block text-destructive">{{ textoAtraso(p.diasAtraso) }}</span>
        </NuxtLink>
        <p v-if="p.pendiente" class="flex items-center gap-1 rounded-md bg-warning/15 px-2 py-1 text-sm font-medium">
          <CloudUpload class="size-4" /> Pagó {{ soles(p.pendiente) }} · por enviar (sin señal)
        </p>
        <div class="grid grid-cols-2 gap-2">
          <Button size="lg" :disabled="p.saldo <= 0" @click="$emit('pagar', { ...p, cliente: grupo.cliente })">Pagó</Button>
          <Button size="lg" variant="outline" @click="$emit('seguimiento', { ...p, cliente: grupo.cliente })">No pagó</Button>
        </div>
      </div>

      <a v-if="grupo.cliente.telefono" :href="`tel:${grupo.cliente.telefono}`" class="inline-flex items-center gap-1 text-sm font-medium text-primary">
        <Phone class="size-4" /> Llamar: {{ grupo.cliente.telefono }}
      </a>
    </CardContent>
  </Card>
</template>
