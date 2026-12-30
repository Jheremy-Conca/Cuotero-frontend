<script setup>
// Corregir o borrar un pago o un seguimiento mal digitado
const props = defineProps({ tipo: { type: String, required: true }, item: { type: Object, default: null } }); // tipo: 'pago' | 'seguimiento'
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();
const hoy = useHoy();

const f = reactive({ monto: '', fecha: '', nota: '', resultado: '', fechaPromesa: '' });
const confirmarBorrar = ref(false);
const enviando = ref(false);
watch(open, (v) => {
  if (!v || !props.item) return;
  confirmarBorrar.value = false;
  Object.assign(f, {
    monto: props.item.monto != null ? String(props.item.monto) : '',
    fecha: props.item.fecha,
    nota: props.item.nota ?? '',
    resultado: props.item.resultado ?? '',
    fechaPromesa: props.item.fechaPromesa ?? '',
  });
});

const ruta = computed(() => `/${props.tipo === 'pago' ? 'pagos' : 'seguimientos'}/${props.item?.id}`);

async function guardar() {
  const body =
    props.tipo === 'pago'
      ? { monto: leerMonto(f.monto), fecha: f.fecha, nota: f.nota || null }
      : { resultado: f.resultado, fecha: f.fecha, fechaPromesa: f.resultado === 'PROMETIO_PAGO' ? f.fechaPromesa || null : null, nota: f.nota || null };
  enviando.value = true;
  const r = await enviar('PATCH', ruta.value, body, { encolar: false, exito: 'Corregido' });
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('guardado');
  }
}

async function borrar() {
  if (!confirmarBorrar.value) return (confirmarBorrar.value = true);
  enviando.value = true;
  const r = await enviar('DELETE', ruta.value, undefined, { encolar: false, exito: props.tipo === 'pago' ? 'Pago borrado' : 'Seguimiento borrado' });
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('guardado');
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent>
      <SheetHeader>
        <SheetTitle>Corregir {{ tipo }}</SheetTitle>
        <SheetDescription>Para errores de digitación.</SheetDescription>
      </SheetHeader>
      <form v-if="item" class="space-y-3 px-4" @submit.prevent="guardar">
        <div v-if="tipo === 'pago'" class="space-y-1.5">
          <Label for="cor-monto">Monto (S/)</Label>
          <Input id="cor-monto" v-model="f.monto" inputmode="decimal" />
        </div>
        <div v-else class="space-y-1.5">
          <Label>Resultado</Label>
          <div class="grid gap-2">
            <Button v-for="(t, v) in RESULTADOS" :key="v" type="button" :variant="f.resultado === v ? 'default' : 'outline'" @click="f.resultado = v">{{ t }}</Button>
          </div>
        </div>
        <div v-if="tipo === 'seguimiento' && f.resultado === 'PROMETIO_PAGO'" class="space-y-1.5">
          <Label for="cor-promesa">Fecha prometida</Label>
          <Input id="cor-promesa" v-model="f.fechaPromesa" type="date" :min="f.fecha" />
        </div>
        <div class="space-y-1.5">
          <Label for="cor-fecha">Fecha</Label>
          <Input id="cor-fecha" v-model="f.fecha" type="date" :max="hoy" />
        </div>
        <div class="space-y-1.5">
          <Label for="cor-nota">Nota</Label>
          <Input id="cor-nota" v-model="f.nota" maxlength="500" />
        </div>
        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="enviando">Guardar corrección</Button>
        </div>
        <Button type="button" variant="destructive" size="lg" class="w-full" :disabled="enviando" @click="borrar">
          {{ confirmarBorrar ? `Sí, borrar este ${tipo}` : `Borrar ${tipo}` }}
        </Button>
      </form>
    </SheetContent>
  </Sheet>
</template>
