<script setup>
// Crear o editar un cliente.
// diferido: no llama a la API; devuelve { ...datos, nuevo: true } para crearlo junto con su primer pedido.
const props = defineProps({
  cliente: { type: Object, default: null },
  nombreInicial: { type: String, default: '' },
  diferido: Boolean,
});
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();

const f = reactive({ nombre: '', telefono: '', direccion: '', zona: '', notas: '' });
const enviando = ref(false);
watch(open, (v) => {
  if (!v) return;
  const c = props.cliente ?? { nombre: props.nombreInicial };
  for (const k of Object.keys(f)) f[k] = c[k] ?? '';
});

async function guardar() {
  if (!f.nombre.trim()) return;
  if (props.diferido) {
    open.value = false;
    emit('guardado', { ...f, nombre: f.nombre.trim(), nuevo: true });
    return;
  }
  enviando.value = true;
  const body = { ...f };
  const r = props.cliente
    ? await enviar('PUT', `/clientes/${props.cliente.id}`, body, { encolar: false, exito: 'Cliente actualizado' })
    : await enviar('POST', '/clientes', body, { encolar: false, exito: 'Cliente creado' });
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
        <SheetTitle>{{ cliente && !diferido ? 'Editar cliente' : 'Nuevo cliente' }}</SheetTitle>
        <SheetDescription>Nombre, teléfono y dónde cobrarle.</SheetDescription>
      </SheetHeader>
      <form class="space-y-3 px-4" @submit.prevent="guardar">
        <div class="space-y-1.5">
          <Label for="cli-nombre">Nombre *</Label>
          <Input id="cli-nombre" v-model="f.nombre" required maxlength="120" autocomplete="off" />
        </div>
        <div class="space-y-1.5">
          <Label for="cli-tel">Teléfono</Label>
          <Input id="cli-tel" v-model="f.telefono" type="tel" inputmode="tel" maxlength="30" />
        </div>
        <div class="space-y-1.5">
          <Label for="cli-dir">Dirección o referencia</Label>
          <Input id="cli-dir" v-model="f.direccion" maxlength="200" placeholder="Ej. Av. Universitaria (cochera)" />
        </div>
        <div class="space-y-1.5">
          <Label for="cli-zona">Zona</Label>
          <Input id="cli-zona" v-model="f.zona" maxlength="60" placeholder="Ej. El Progreso, Lomas de Zapán" />
        </div>
        <div class="space-y-1.5">
          <Label for="cli-notas">Notas</Label>
          <Textarea id="cli-notas" v-model="f.notas" maxlength="1000" />
        </div>
        <Button type="submit" size="xl" class="w-full" :disabled="enviando || !f.nombre.trim()">
          {{ enviando ? 'Guardando…' : diferido ? 'Listo' : 'Guardar' }}
        </Button>
      </form>
    </SheetContent>
  </Sheet>
</template>
