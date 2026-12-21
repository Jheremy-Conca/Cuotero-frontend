<script setup>
// Editar cuota, patrón, estado, notas y datos de migración de un pedido
const props = defineProps({ venta: { type: Object, required: true } });
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();

const f = reactive({});
const patron = ref({});
const enviando = ref(false);
const migrada = computed(() => props.venta.saldoInicial != null);
const conLineas = computed(() => !!props.venta.detalles?.length);
const lineas = ref([]);
const lineasOriginales = ref('');
const intentado = ref(false);

watch(open, (v) => {
  if (!v) return;
  const x = props.venta;
  Object.assign(f, {
    articulo: x.articuloBase ?? x.articulo, // sin los productos agregados después
    cuotaPactada: String(x.cuotaPactada),
    precioTotal: String(x.precioTotal),
    precioContado: x.precioContado != null ? String(x.precioContado) : '',
    saldoInicial: x.saldoInicial != null ? String(x.saldoInicial) : '',
    fechaVenta: x.fechaVenta,
    primerCobro: x.primerCobro ?? '',
    estado: x.estado,
    notas: x.notas ?? '',
  });
  patron.value = { frecuencia: x.frecuencia, diaSemana: x.diaSemana, diasMes: [...x.diasMes] };
  lineas.value = lineasDesdeDetalles(x.detalles ?? []);
  lineasOriginales.value = JSON.stringify(detallesParaApi(lineas.value));
  intentado.value = false;
});
// solo se mandan las líneas si cambiaron (así no se reescriben en cada edición)
const lineasCambiaron = computed(() => JSON.stringify(detallesParaApi(lineas.value)) !== lineasOriginales.value);
const sumaLineas = computed(() => totalLineas(lineas.value));

const estados = computed(() =>
  props.venta.estado === 'PAGADA'
    ? [{ v: 'PAGADA', t: 'Pagado' }, { v: 'RECOGIDA', t: 'Recogido' }]
    : [{ v: 'ACTIVA', t: 'Activo' }, { v: 'RECOGIDA', t: 'Recogido' }],
);

async function guardar() {
  const cuota = leerMonto(f.cuotaPactada);
  const total = leerMonto(f.precioTotal);
  if (!cuota || !total) return useAviso().error('Revisa la cuota y el precio total');
  intentado.value = true;
  if (conLineas.value && erroresLineas(lineas.value).some(Boolean)) return useAviso().error('Completa los productos');
  const cambios = {
    ...(conLineas.value ? lineasCambiaron.value && { detalles: detallesParaApi(lineas.value) } : { articulo: f.articulo }),
    cuotaPactada: cuota,
    precioTotal: total,
    precioContado: f.precioContado ? leerMonto(f.precioContado) : null,
    fechaVenta: f.fechaVenta,
    primerCobro: f.primerCobro || null,
    notas: f.notas || null,
    ...patron.value,
  };
  if (migrada.value) cambios.saldoInicial = leerMonto(f.saldoInicial);
  if (f.estado !== props.venta.estado) cambios.estado = f.estado;
  enviando.value = true;
  const r = await enviar('PATCH', `/ventas/${props.venta.id}`, cambios, { encolar: false, exito: 'Pedido actualizado' });
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('guardado', r);
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent>
      <SheetHeader>
        <SheetTitle>Editar pedido</SheetTitle>
        <SheetDescription>Cuota, día de cobro, estado y datos de la tarjeta.</SheetDescription>
      </SheetHeader>
      <form class="space-y-4 px-4" @submit.prevent="guardar">
        <div class="space-y-1.5">
          <Label>Estado</Label>
          <div class="grid grid-cols-2 gap-2">
            <Button v-for="e in estados" :key="e.v" type="button" :variant="f.estado === e.v ? 'default' : 'outline'" @click="f.estado = e.v">{{ e.t }}</Button>
          </div>
          <p v-if="f.estado === 'RECOGIDA' && venta.estado !== 'RECOGIDA'" class="text-sm text-muted-foreground">Se recogió la mercadería: ya no aparecerá en la cobranza.</p>
        </div>
        <div class="space-y-1.5">
          <Label for="ed-cuota">Cuota pactada (S/)</Label>
          <Input id="ed-cuota" v-model="f.cuotaPactada" inputmode="decimal" />
        </div>
        <div class="space-y-1.5">
          <Label>Día de cobro</Label>
          <SelectorPatron v-model="patron" />
        </div>
        <div v-if="conLineas" class="space-y-1.5">
          <Label>Productos</Label>
          <LineasPedido v-model="lineas" :intentado="intentado" />
        </div>
        <div v-else class="space-y-1.5">
          <Label for="ed-art">Artículo</Label>
          <Input id="ed-art" v-model="f.articulo" maxlength="200" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="ed-total">Precio total</Label>
            <Input id="ed-total" v-model="f.precioTotal" inputmode="decimal" />
            <button v-if="conLineas && sumaLineas && sumaLineas !== leerMonto(f.precioTotal)" type="button" class="text-left text-xs text-primary" @click="f.precioTotal = String(sumaLineas)">
              Suma de productos {{ soles(sumaLineas) }} · usar
            </button>
          </div>
          <div class="space-y-1.5">
            <Label for="ed-contado">Precio contado</Label>
            <Input id="ed-contado" v-model="f.precioContado" inputmode="decimal" placeholder="Opcional" />
          </div>
        </div>
        <div v-if="migrada" class="space-y-1.5">
          <Label for="ed-saldo">Saldo al migrar la tarjeta</Label>
          <Input id="ed-saldo" v-model="f.saldoInicial" inputmode="decimal" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="ed-fv">Fecha de venta</Label>
            <Input id="ed-fv" v-model="f.fechaVenta" type="date" />
          </div>
          <div class="space-y-1.5">
            <Label for="ed-pc">Primer cobro</Label>
            <Input id="ed-pc" v-model="f.primerCobro" type="date" />
          </div>
        </div>
        <div class="space-y-1.5">
          <Label for="ed-notas">Notas</Label>
          <Textarea id="ed-notas" v-model="f.notas" maxlength="2000" />
        </div>
        <Button type="submit" size="xl" class="w-full" :disabled="enviando">{{ enviando ? 'Guardando…' : 'Guardar cambios' }}</Button>
      </form>
    </SheetContent>
  </Sheet>
</template>
