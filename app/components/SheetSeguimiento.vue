<script setup>
// Registrar seguimiento (intento de cobro sin pago) o promesa de pago.
const props = defineProps({ pedido: { type: Object, default: null } });
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['registrado']);
const { enviar } = useRegistrar();

const hoy = useHoy();
const resultado = ref('');
const fechaPromesa = ref('');
const nota = ref('');
const enviando = ref(false);

watch(open, (v) => {
  if (v) {
    resultado.value = '';
    fechaPromesa.value = '';
    nota.value = '';
  }
});

const opciones = [
  { valor: 'NO_RESPONDIO', texto: 'No respondió', ayuda: 'No estaba o no contestó' },
  { valor: 'SIN_FECHA', texto: 'No pudo, sin fecha', ayuda: 'No tiene y no dijo cuándo' },
  { valor: 'PROMETIO_PAGO', texto: 'Prometió pagar', ayuda: 'Dio una fecha' },
];
const rapidas = computed(() => {
  const xs = [
    { t: 'Mañana', f: sumarDias(hoy.value, 1) },
    { t: 'Pasado', f: sumarDias(hoy.value, 2) },
    { t: 'Sábado', f: proximoDiaSemana(hoy.value, 6) },
    { t: 'Lunes', f: proximoDiaSemana(hoy.value, 1) },
    { t: 'En 1 semana', f: sumarDias(hoy.value, 7) },
  ];
  return xs.filter((x, i) => xs.findIndex((y) => y.f === x.f) === i); // sin fechas repetidas
});

const maxPromesa = computed(() => sumarDias(hoy.value, 90)); // igual que la API
const error = computed(() => {
  if (!resultado.value) return 'Elige qué pasó';
  if (resultado.value === 'PROMETIO_PAGO') {
    if (!fechaPromesa.value) return 'Elige la fecha prometida';
    if (fechaPromesa.value < hoy.value) return 'La fecha prometida no puede ser pasada';
    if (fechaPromesa.value > maxPromesa.value) return 'La fecha prometida no puede pasar de 3 meses';
  }
  return '';
});

async function registrar() {
  if (error.value) return;
  enviando.value = true;
  const promesa = resultado.value === 'PROMETIO_PAGO';
  const r = await enviar(
    'POST',
    `/ventas/${props.pedido.ventaId}/seguimientos`,
    { resultado: resultado.value, fecha: hoy.value, fechaPromesa: promesa ? fechaPromesa.value : null, nota: nota.value || null },
    {
      descripcion: `Seguimiento de ${props.pedido.cliente?.nombre ?? ''}`,
      exito: promesa ? `Anotado: pagará ${fechaRelativa(fechaPromesa.value, hoy.value)}` : 'Seguimiento anotado',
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
    <SheetContent>
      <SheetHeader>
        <SheetTitle>No pagó: ¿qué pasó?</SheetTitle>
        <SheetDescription v-if="pedido">{{ pedido.cliente?.nombre }} · {{ pedido.articulo }}</SheetDescription>
      </SheetHeader>
      <form v-if="pedido" class="space-y-4 px-4" @submit.prevent="registrar">
        <div class="grid gap-2" role="radiogroup" aria-label="¿Qué pasó?">
          <button
            v-for="o in opciones"
            :key="o.valor"
            type="button"
            role="radio"
            :aria-checked="resultado === o.valor"
            class="flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition"
            :class="resultado === o.valor ? 'border-primary bg-primary/5' : 'border-border bg-card'"
            @click="resultado = o.valor"
          >
            <span class="font-semibold">{{ o.texto }}</span>
            <span class="text-sm text-muted-foreground">{{ o.ayuda }}</span>
          </button>
        </div>

        <div v-if="resultado === 'PROMETIO_PAGO'" class="space-y-2">
          <Label for="fecha-promesa">¿Cuándo pagará?</Label>
          <div class="flex flex-wrap gap-2">
            <Button
              v-for="r in rapidas"
              :key="r.t"
              type="button"
              size="sm"
              :variant="fechaPromesa === r.f ? 'default' : 'secondary'"
              @click="fechaPromesa = r.f"
            >
              {{ r.t }} {{ fechaCorta(r.f) }}
            </Button>
          </div>
          <Input id="fecha-promesa" v-model="fechaPromesa" type="date" :min="hoy" :max="maxPromesa" />
          <p v-if="error && fechaPromesa" class="text-sm font-medium text-destructive">{{ error }}</p>
        </div>

        <div class="space-y-2">
          <Label for="nota-seg">Nota (opcional)</Label>
          <Input id="nota-seg" v-model="nota" maxlength="500" placeholder="Ej. cobra su quincena el 15" />
        </div>

        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="!!error || enviando">
          {{ enviando ? 'Guardando…' : 'Guardar' }}
        </Button>
        </div>
      </form>
    </SheetContent>
  </Sheet>
</template>
