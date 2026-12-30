<script setup>
// Registrar pago: monto libre (sugerido = cuota), fecha visible (hoy, editable), nota opcional. Muestra el saldo resultante.
// Al guardar no se cierra de golpe: muestra una confirmación grande (pagó, cuánto debe ahora) con el botón "Listo".
import { CircleCheckBig, CloudUpload } from '@lucide/vue';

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
const hecho = ref(null); // { monto, debe, encolado, nombre }

const sugerido = computed(() => (props.pedido ? Math.min(props.pedido.cuotaPactada, props.pedido.saldo) : 0));
watch(open, (v) => {
  if (v && props.pedido) {
    monto.value = String(sugerido.value);
    fecha.value = hoy.value;
    nota.value = '';
    verMas.value = false;
    hecho.value = null;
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
    { descripcion: `Pago ${soles(valor.value)} de ${props.pedido.cliente?.nombre ?? ''}`, aviso: false },
  );
  enviando.value = false;
  if (r) {
    hecho.value = { monto: valor.value, debe: saldoDespues.value, encolado: !!r.encolado, nombre: props.pedido.cliente?.nombre ?? '' };
    emit('registrado', r);
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent>
      <div v-if="hecho" class="flex flex-col items-center px-4 pt-8 pb-4 text-center" role="status">
        <CloudUpload v-if="hecho.encolado" class="mb-3 size-16 text-warning" />
        <CircleCheckBig v-else class="mb-3 size-16 text-primary" />
        <SheetTitle class="text-2xl">{{ hecho.encolado ? 'Pago guardado' : 'Pago registrado' }}</SheetTitle>
        <SheetDescription class="mt-1 text-base">{{ hecho.nombre }} pagó <strong class="text-foreground">{{ soles(hecho.monto) }}</strong></SheetDescription>
        <p v-if="hecho.debe === 0" class="mt-4 rounded-xl bg-primary/10 px-4 py-3 text-lg font-semibold text-primary">¡Terminó de pagar este pedido!</p>
        <p v-else class="mt-4 rounded-xl bg-muted px-4 py-3 text-lg">Ahora debe <strong>{{ soles(hecho.debe) }}</strong></p>
        <p v-if="hecho.encolado" class="mt-3 text-sm text-muted-foreground">No hay señal. Quedó guardado en el celular y se enviará solo cuando vuelva la señal.</p>
        <Button size="xl" class="mt-6 w-full" @click="open = false">Listo</Button>
      </div>
      <template v-else>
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
        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="!!error || enviando">
          {{ enviando ? 'Guardando…' : `Registrar ${valor ? solesCorto(valor) : 'pago'}` }}
        </Button>
        </div>

        <button v-if="!verMas" type="button" class="text-sm font-medium text-primary underline" @click="verMas = true">
          Agregar nota
        </button>
        <div v-else class="space-y-2">
          <Label for="nota-pago">Nota (opcional)</Label>
          <Input id="nota-pago" v-model="nota" maxlength="500" />
        </div>

      </form>
      </template>
    </SheetContent>
  </Sheet>
</template>
