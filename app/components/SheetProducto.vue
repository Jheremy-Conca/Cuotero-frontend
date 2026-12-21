<script setup>
// Crear o editar un producto del catálogo. Archivar en vez de borrar (los pedidos viejos lo siguen usando).
const props = defineProps({
  producto: { type: Object, default: null },
  nombreInicial: { type: String, default: '' },
});
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();
const aviso = useAviso();

const f = reactive({ nombre: '', categoria: '', precioCuotas: '', precioContado: '', controlaStock: true });
const enviando = ref(false);
const intentado = ref(false);

watch(open, (v) => {
  if (!v) return;
  intentado.value = false;
  const p = props.producto;
  Object.assign(f, {
    nombre: p?.nombre ?? props.nombreInicial,
    categoria: p?.categoria ?? '',
    precioCuotas: p?.precioCuotas != null ? String(p.precioCuotas) : '',
    precioContado: p?.precioContado != null ? String(p.precioContado) : '',
    controlaStock: p?.controlaStock ?? true,
  });
});

const errores = computed(() => {
  const e = {};
  if (f.nombre.trim().length < 2) e.nombre = 'Escribe el nombre (mínimo 2 letras)';
  if (f.precioCuotas && !leerMonto(f.precioCuotas)) e.precioCuotas = 'Monto inválido';
  if (f.precioContado && !leerMonto(f.precioContado)) e.precioContado = 'Monto inválido';
  return e;
});
const err = (k) => intentado.value && errores.value[k];

async function guardar() {
  intentado.value = true;
  if (Object.keys(errores.value).length) return aviso.error('Revisa los campos marcados');
  const body = {
    nombre: f.nombre.trim(),
    categoria: f.categoria.trim() || null,
    precioCuotas: f.precioCuotas ? leerMonto(f.precioCuotas) : null,
    precioContado: f.precioContado ? leerMonto(f.precioContado) : null,
    controlaStock: f.controlaStock,
  };
  enviando.value = true;
  const r = props.producto
    ? await enviar('PUT', `/productos/${props.producto.id}`, body, { encolar: false, exito: 'Producto actualizado' })
    : await enviar('POST', '/productos', body, { encolar: false, exito: 'Producto agregado al catálogo' });
  enviando.value = false;
  if (r) {
    open.value = false;
    emit('guardado', r);
  }
}

async function cambiarActivo() {
  enviando.value = true;
  const activo = !props.producto.activo;
  const r = await enviar('PUT', `/productos/${props.producto.id}`, { activo }, { encolar: false, exito: activo ? 'Producto activado' : 'Producto archivado' });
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
        <SheetTitle>{{ producto ? 'Editar producto' : 'Nuevo producto' }}</SheetTitle>
        <SheetDescription>Lo que vendes, con su precio a cuotas.</SheetDescription>
      </SheetHeader>
      <form class="space-y-3 px-4" @submit.prevent="guardar">
        <div class="space-y-1.5">
          <Label for="prod-nombre">Nombre *</Label>
          <Input id="prod-nombre" v-model="f.nombre" maxlength="80" autocomplete="off" placeholder="Ej. Ropero niño 2 puertas" :aria-invalid="!!err('nombre')" />
          <p v-if="err('nombre')" class="text-sm text-destructive">{{ errores.nombre }}</p>
        </div>
        <div class="space-y-1.5">
          <Label for="prod-cat">Categoría</Label>
          <Input id="prod-cat" v-model="f.categoria" maxlength="60" placeholder="Ej. Roperos, Colchones" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="prod-cuotas">Precio a cuotas</Label>
            <Input id="prod-cuotas" v-model="f.precioCuotas" inputmode="decimal" placeholder="Opcional" :aria-invalid="!!err('precioCuotas')" />
            <p v-if="err('precioCuotas')" class="text-sm text-destructive">{{ errores.precioCuotas }}</p>
          </div>
          <div class="space-y-1.5">
            <Label for="prod-contado">Precio contado</Label>
            <Input id="prod-contado" v-model="f.precioContado" inputmode="decimal" placeholder="Opcional" :aria-invalid="!!err('precioContado')" />
            <p v-if="err('precioContado')" class="text-sm text-destructive">{{ errores.precioContado }}</p>
          </div>
        </div>
        <div class="space-y-1.5">
          <Label>¿Cómo lo vendes?</Label>
          <div class="grid grid-cols-2 gap-2">
            <Button type="button" :variant="f.controlaStock ? 'default' : 'outline'" @click="f.controlaStock = true">De almacén</Button>
            <Button type="button" :variant="!f.controlaStock ? 'default' : 'outline'" @click="f.controlaStock = false">Hecho a pedido</Button>
          </div>
          <p class="text-xs text-muted-foreground">Lo hecho a pedido no llevará control de stock.</p>
        </div>
        <Button type="submit" size="xl" class="w-full" :disabled="enviando">{{ enviando ? 'Guardando…' : 'Guardar' }}</Button>
        <Button v-if="producto" type="button" variant="ghost" class="w-full" :disabled="enviando" @click="cambiarActivo">
          {{ producto.activo ? 'Archivar (ya no lo vendo)' : 'Volver a activar' }}
        </Button>
      </form>
    </SheetContent>
  </Sheet>
</template>
