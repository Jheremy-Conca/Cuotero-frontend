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
    inicial: x.inicial ? String(x.inicial) : '',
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
  corregirTotal.value = false;
});
// solo se mandan las líneas si cambiaron (así no se reescriben en cada edición)
const lineasCambiaron = computed(() => JSON.stringify(detallesParaApi(lineas.value)) !== lineasOriginales.value);
const sumaLineas = computed(() => totalLineas(lineas.value));
// Con productos, el total es su suma. Pedidos antiguos con un total distinto se pueden corregir con un toque.
const corregirTotal = ref(false);
const totalNoCuadra = computed(() => conLineas.value && !lineasCambiaron.value && Math.abs(sumaLineas.value - props.venta.precioTotal) >= 0.01);
const totalMostrado = computed(() => {
  if (!conLineas.value) return leerMonto(f.precioTotal);
  return lineasCambiaron.value || corregirTotal.value ? sumaLineas.value : props.venta.precioTotal;
});

const estados = computed(() =>
  props.venta.estado === 'PAGADA'
    ? [{ v: 'PAGADA', t: 'Pagado' }, { v: 'RECOGIDA', t: 'Recogido' }]
    : [{ v: 'ACTIVA', t: 'Activo' }, { v: 'RECOGIDA', t: 'Recogido' }],
);

async function guardar() {
  const cuota = leerMonto(f.cuotaPactada);
  const total = totalMostrado.value;
  const inicial = f.inicial ? leerMonto(f.inicial) : 0;
  if (!cuota || !total) return useAviso().error('Revisa la cuota y el precio total');
  intentado.value = true;
  if (conLineas.value && erroresLineas(lineas.value).some(Boolean)) return useAviso().error('Completa los productos');
  if (inicial == null || (!migrada.value && inicial >= total)) return useAviso().error('La inicial debe ser menor al precio total');
  const cambios = {
    ...(conLineas.value ? lineasCambiaron.value && { detalles: detallesParaApi(lineas.value) } : { articulo: f.articulo }),
    cuotaPactada: cuota,
    precioTotal: total,
    ...(!migrada.value && { inicial }),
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
          <div v-if="conLineas" class="space-y-1.5">
            <Label>Precio total</Label>
            <p class="flex h-10 items-center rounded-md border bg-muted px-3 font-semibold">{{ soles(totalMostrado) }}</p>
            <p v-if="lineasCambiaron" class="text-xs text-primary">Nueva suma de los productos</p>
            <template v-else-if="totalNoCuadra && !corregirTotal">
              <p class="text-xs text-warning">No coincide con la suma de los productos ({{ soles(sumaLineas) }}).</p>
              <button type="button" class="text-left text-xs font-medium text-primary underline" @click="corregirTotal = true">Usar {{ soles(sumaLineas) }}</button>
            </template>
            <p v-else class="text-xs text-muted-foreground">Suma de los productos</p>
          </div>
          <div v-else class="space-y-1.5">
            <Label for="ed-total">Precio total</Label>
            <Input id="ed-total" v-model="f.precioTotal" inputmode="decimal" />
          </div>
          <div v-if="!migrada" class="space-y-1.5">
            <Label for="ed-inicial">Inicial</Label>
            <Input id="ed-inicial" v-model="f.inicial" inputmode="decimal" placeholder="0" />
            <p class="text-xs text-muted-foreground">Lo que dejó al llevarse</p>
          </div>
          <div class="space-y-1.5">
            <Label for="ed-contado">Precio al contado</Label>
            <Input id="ed-contado" v-model="f.precioContado" inputmode="decimal" placeholder="Opcional" />
            <p class="text-xs text-muted-foreground">Solo de referencia</p>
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
        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="enviando">{{ enviando ? 'Guardando…' : 'Guardar cambios' }}</Button>
        </div>
      </form>
    </SheetContent>
  </Sheet>
</template>
