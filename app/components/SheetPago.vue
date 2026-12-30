<script setup>
// Registrar pago: monto libre (sugerido = cuota), fecha visible (hoy, editable), nota opcional. Muestra el saldo resultante.
const props = defineProps({
  pedido: { type: Object, default: null }, // { ventaId, articulo, saldo, cuotaPactada, cliente }
});
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['registrado']);
const { enviar } = useRegistrar();

const hoy = useHoy();
const monto = ref('');
const fecha = ref(hoy.value);
const nota = ref('');
const verMas = ref(false);
const enviando = ref(false);

const sugerido = computed(() => (props.pedido ? Math.min(props.pedido.cuotaPactada, props.pedido.saldo) : 0));
watch(open, (v) => {
  if (v && props.pedido) {
    monto.value = String(sugerido.value);
    fecha.value = hoy.value;
    nota.value = '';
    verMas.value = false;
  }
});

const valor = computed(() => leerMonto(monto.value));
const saldoDespues = computed(() => (props.pedido && valor.value != null ? Math.round((props.pedido.saldo - valor.value) * 100) / 100 : null));
const error = computed(() => {
  if (!props.pedido) return '';
  if (valor.value == null || valor.value <= 0) return 'Escribe un monto mayor a 0';
  if (valor.value > props.pedido.saldo) return `No puede ser más que el saldo (${soles(props.pedido.saldo)})`;
  if (!fecha.value) return 'Elige la fecha del pago';
  if (fecha.value > hoy.value) return 'La fecha no puede ser futura';
  return '';
});
const rapidos = computed(() => {
  if (!props.pedido) return [];
  const xs = [props.pedido.cuotaPactada / 2, props.pedido.cuotaPactada, props.pedido.saldo].map((x) => Math.round(x * 100) / 100);
  return [...new Set(xs)].filter((x) => x > 0 && x <= props.pedido.saldo);
});

async function registrar() {
  if (error.value) return;
  enviando.value = true;
  const r = await enviar(
    'POST',
    `/ventas/${props.pedido.ventaId}/pagos`,
    { monto: valor.value, fecha: fecha.value, nota: nota.value || null },
    {
      descripcion: `Pago ${soles(valor.value)} de ${props.pedido.cliente?.nombre ?? ''}`,
      exito: saldoDespues.value === 0 ? '¡Pago registrado! El pedido quedó pagado.' : `Pago registrado. Saldo: ${soles(saldoDespues.value)}`,
    },
  );
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('registrado', r);
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <!-- Sin autofoco: el monto ya viene sugerido y el teclado taparía el botón -->
    <SheetContent @open-auto-focus="(e) => e.preventDefault()">
      <SheetHeader>
        <SheetTitle>Registrar pago</SheetTitle>
        <SheetDescription v-if="pedido">{{ pedido.cliente?.nombre }} · {{ pedido.articulo }}</SheetDescription>
      </SheetHeader>
      <form v-if="pedido" class="space-y-4 px-4 pb-2" @submit.prevent="registrar">
        <div class="space-y-2">
          <Label for="monto">Monto (S/)</Label>
          <Input id="monto" v-model="monto" inputmode="decimal" autocomplete="off" class="h-14 text-2xl font-semibold" :aria-invalid="!!error" />
          <div class="flex flex-wrap gap-2">
            <Button v-for="r in rapidos" :key="r" type="button" variant="secondary" size="sm" @click="monto = String(r)">
              {{ r === pedido.saldo ? `Todo ${solesCorto(r)}` : solesCorto(r) }}
            </Button>
          </div>
        </div>

        <div class="space-y-2">
          <Label for="fecha-pago">Fecha del pago</Label>
          <Input id="fecha-pago" v-model="fecha" type="date" :max="hoy" />
          <p v-if="fecha" class="text-xs text-muted-foreground">Pagó {{ fechaRelativa(fecha, hoy) }}</p>
        </div>

        <div class="rounded-lg bg-muted px-3 py-2 text-sm">
          <div class="flex justify-between"><span>Debe ahora</span><span>{{ soles(pedido.saldo) }}</span></div>
          <div class="flex justify-between font-semibold">
            <span>Quedará debiendo</span><span>{{ saldoDespues != null && saldoDespues >= 0 ? soles(saldoDespues) : '—' }}</span>
          </div>
          <p v-if="valor && valor < Math.min(pedido.cuotaPactada, pedido.saldo)" class="mt-1 text-xs text-muted-foreground">
            Menos que la cuota ({{ soles(pedido.cuotaPactada) }}). Se anota igual.
          </p>
        </div>

        <p v-if="error && monto !== ''" class="text-sm font-medium text-destructive">{{ error }}</p>
        <Button type="submit" size="xl" class="w-full" :disabled="!!error || enviando">
          {{ enviando ? 'Guardando…' : `Registrar ${valor ? solesCorto(valor) : 'pago'}` }}
        </Button>

        <button v-if="!verMas" type="button" class="text-sm font-medium text-primary underline" @click="verMas = true">
          Agregar nota
        </button>
        <div v-else class="space-y-2">
          <Label for="nota-pago">Nota (opcional)</Label>
          <Input id="nota-pago" v-model="nota" maxlength="500" />
        </div>

      </form>
    </SheetContent>
  </Sheet>
</template>
