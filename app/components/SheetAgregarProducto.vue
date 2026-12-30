<script setup>
import { Minus, Package, Plus, Search, X } from '@lucide/vue';

// El cliente se lleva otro producto y se suma al mismo pedido (como "Saldo cubrecama" en la tarjeta).
// Sube el saldo; los pagos anteriores no cambian. Opcionalmente sube la cuota.
const props = defineProps({ venta: { type: Object, required: true } });
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();
const hoy = useHoy();

const f = reactive({ producto: null, libre: false, descripcion: '', cantidad: 1, precio: '', cuota: '', fecha: hoy.value });
const intentado = ref(false);
const enviando = ref(false);

watch(open, (v) => {
  if (!v) return;
  intentado.value = false;
  Object.assign(f, { producto: null, libre: false, descripcion: '', cantidad: 1, precio: '', cuota: String(props.venta.cuotaPactada), fecha: hoy.value });
});

function elegir(p) {
  f.producto = p;
  f.libre = false;
}
function libre(texto) {
  f.producto = null;
  f.libre = true;
  f.descripcion = texto;
}
function limpiar() {
  f.producto = null;
  f.libre = false;
  f.descripcion = '';
}
function cambiarCantidad(d) {
  f.cantidad = Math.min(999, Math.max(1, (f.cantidad || 1) + d));
}

const monto = computed(() => {
  const p = leerMonto(f.precio);
  return p && f.cantidad >= 1 ? Math.round(p * f.cantidad * 100) / 100 : null;
});
const saldoDespues = computed(() => (monto.value ? Math.round((props.venta.cobro.saldo + monto.value) * 100) / 100 : null));

const errores = computed(() => {
  const e = {};
  if (!f.producto && !f.descripcion.trim()) e.producto = 'Elige un producto o escríbelo';
  if (!Number.isInteger(f.cantidad) || f.cantidad < 1) e.cantidad = 'Cantidad mínima 1';
  if (!leerMonto(f.precio)) e.precio = 'Escribe el precio';
  if (!leerMonto(f.cuota)) e.cuota = 'Escribe la cuota';
  if (!f.fecha || f.fecha > hoy.value) e.fecha = 'La fecha no puede ser futura';
  else if (f.fecha < props.venta.fechaVenta) e.fecha = 'No puede ser antes de la venta';
  return e;
});
const err = (k) => intentado.value && errores.value[k];

async function guardar() {
  intentado.value = true;
  if (Object.keys(errores.value).length) return;
  const body = {
    ...(f.producto ? { productoId: f.producto.id } : { descripcion: f.descripcion.trim() }),
    cantidad: f.cantidad,
    precioUnitario: leerMonto(f.precio),
    fecha: f.fecha,
    ...(leerMonto(f.cuota) !== props.venta.cuotaPactada && { cuotaPactada: leerMonto(f.cuota) }),
  };
  enviando.value = true;
  const r = await enviar('POST', `/ventas/${props.venta.id}/agregados`, body, { encolar: false, exito: `Agregado. Ahora debe ${soles(saldoDespues.value)}` });
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('guardado', r);
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent class="max-h-[92dvh] overflow-y-auto">
      <SheetHeader>
        <SheetTitle>Agregar producto</SheetTitle>
        <SheetDescription>Se suma a este pedido y sube el saldo. Los pagos anteriores no cambian.</SheetDescription>
      </SheetHeader>
      <form class="space-y-4 px-4 pb-4" @submit.prevent="guardar">
        <div class="space-y-1.5">
          <Label>Producto</Label>
          <div v-if="f.producto" class="flex min-h-12 items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <Package class="size-4 shrink-0 text-muted-foreground" />
            <p class="line-clamp-2 min-w-0 flex-1 font-medium leading-snug">{{ f.producto.nombre }}</p>
            <button type="button" class="rounded-full p-1 text-muted-foreground" aria-label="Cambiar producto" @click="limpiar"><X class="size-4" /></button>
          </div>
          <div v-else-if="f.libre" class="space-y-1">
            <Input v-model="f.descripcion" maxlength="120" placeholder="Ej. Cubrecama" aria-label="Producto" />
            <button type="button" class="inline-flex items-center gap-1 text-sm font-medium text-primary" @click="limpiar"><Search class="size-3.5" /> Buscar en el catálogo</button>
          </div>
          <BuscadorProducto v-else @elegido="elegir" @libre="libre" />
          <p v-if="err('producto')" class="text-sm text-destructive">{{ errores.producto }}</p>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="ag-cant">Cantidad</Label>
            <div class="flex items-center gap-1">
              <Button type="button" variant="outline" size="icon" aria-label="Uno menos" :disabled="f.cantidad <= 1" @click="cambiarCantidad(-1)"><Minus /></Button>
              <Input id="ag-cant" v-model.number="f.cantidad" inputmode="numeric" class="text-center" :aria-invalid="!!err('cantidad')" />
              <Button type="button" variant="outline" size="icon" aria-label="Uno más" @click="cambiarCantidad(1)"><Plus /></Button>
            </div>
          </div>
          <div class="space-y-1.5">
            <Label for="ag-precio">Precio de cada uno (S/)</Label>
            <Input id="ag-precio" v-model="f.precio" inputmode="decimal" :aria-invalid="!!err('precio')" />
            <p v-if="err('precio')" class="text-sm text-destructive">{{ errores.precio }}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="ag-cuota">Cuota (S/)</Label>
            <Input id="ag-cuota" v-model="f.cuota" inputmode="decimal" :aria-invalid="!!err('cuota')" />
            <p v-if="err('cuota')" class="text-sm text-destructive">{{ errores.cuota }}</p>
          </div>
          <div class="space-y-1.5">
            <Label for="ag-fecha">Fecha</Label>
            <Input id="ag-fecha" v-model="f.fecha" type="date" :min="venta.fechaVenta" :max="hoy" :aria-invalid="!!err('fecha')" />
            <p v-if="err('fecha')" class="text-sm text-destructive">{{ errores.fecha }}</p>
          </div>
        </div>

        <div class="rounded-lg bg-muted p-3 text-sm">
          <div class="flex justify-between"><span>Debe ahora</span><span>{{ soles(venta.cobro.saldo) }}</span></div>
          <div v-if="monto" class="flex justify-between"><span>Se agrega</span><span>+ {{ soles(monto) }}</span></div>
          <div v-if="saldoDespues != null" class="mt-1 flex justify-between border-t pt-1 font-semibold"><span>Debe en total</span><span>{{ soles(saldoDespues) }}</span></div>
          <p v-if="venta.estado === 'PAGADA'" class="mt-1 text-xs text-muted-foreground">El pedido estaba pagado: vuelve a cobrarse desde la fecha del producto agregado.</p>
        </div>

        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="enviando">{{ enviando ? 'Guardando…' : 'Agregar al pedido' }}</Button>
        </div>
      </form>
    </SheetContent>
  </Sheet>
</template>
