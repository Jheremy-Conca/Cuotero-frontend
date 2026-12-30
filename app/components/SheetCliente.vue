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
const { $api } = useNuxtApp();

const f = reactive({ nombre: '', telefono: '', direccion: '', zona: '', notas: '' });
const enviando = ref(false);
const repetido = ref(null); // cliente que ya existe con ese nombre
const permitirRepetido = ref(false);
watch(open, (v) => {
  if (!v) return;
  repetido.value = null;
  permitirRepetido.value = false;
  const c = props.cliente ?? { nombre: props.nombreInicial };
  for (const k of Object.keys(f)) f[k] = c[k] ?? '';
});

const normalizar = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
watch(() => f.nombre, () => {
  repetido.value = null;
  permitirRepetido.value = false;
});

// Antes de crear: ¿ya hay alguien con ese nombre? (si no hay señal, decide la API)
async function buscarRepetido() {
  if (props.cliente && !props.diferido) return null;
  try {
    const primera = f.nombre.trim().split(/\s+/)[0]; // se busca por la primera palabra y se compara el nombre completo
    const { datos } = await $api.get(`/clientes?q=${encodeURIComponent(primera)}`);
    return datos.find((c) => normalizar(c.nombre) === normalizar(f.nombre)) ?? null;
  } catch {
    return null;
  }
}

async function guardar() {
  if (!f.nombre.trim()) return;
  enviando.value = true;
  if (!permitirRepetido.value) {
    const r = await buscarRepetido();
    if (r) {
      repetido.value = r;
      enviando.value = false;
      return;
    }
  }
  const extra = props.cliente && !props.diferido ? {} : { permitirRepetido: permitirRepetido.value || undefined };
  if (props.diferido) {
    enviando.value = false;
    open.value = false;
    emit('guardado', { ...f, nombre: f.nombre.trim(), ...extra, nuevo: true });
    return;
  }
  const body = { ...f, ...extra };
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
        <Alert v-if="repetido" variant="warning">
          <AlertTitle class="line-clamp-none">Ya tienes un cliente llamado “{{ repetido.nombre }}”</AlertTitle>
          <AlertDescription>
            <p>{{ [repetido.zona, repetido.telefono].filter(Boolean).join(' · ') || 'Sin zona ni teléfono' }}<span v-if="repetido.deudaTotal"> · debe {{ soles(repetido.deudaTotal) }}</span></p>
            <p>Si es la misma persona, usa ese cliente. Si es otra, cámbiale un poco el nombre o créalo igual.</p>
            <div class="mt-2 flex flex-wrap gap-3">
              <NuxtLink :to="`/clientes/${repetido.id}`" class="font-semibold underline" @click="open = false">Ver ese cliente</NuxtLink>
              <button type="button" class="font-semibold underline" @click="(permitirRepetido = true), guardar()">Es otra persona: crear igual</button>
            </div>
          </AlertDescription>
        </Alert>
        <!-- Fijo abajo: con el teclado abierto el botón sigue a la vista -->
        <div v-if="!repetido" class="sticky bottom-0 z-10 -mx-4 bg-background px-4 py-2 shadow-[0_1rem_0_0_var(--background)]">
          <Button type="submit" size="xl" class="w-full" :disabled="enviando || !f.nombre.trim()">
          {{ enviando ? 'Guardando…' : diferido ? 'Listo' : 'Guardar' }}
        </Button>
        </div>
      </form>
    </SheetContent>
  </Sheet>
</template>
