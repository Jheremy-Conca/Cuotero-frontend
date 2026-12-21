<script setup>
// Ver un producto agregado al pedido y quitarlo si se anotó por error
const props = defineProps({ item: { type: Object, default: null } });
const open = defineModel('open', { type: Boolean, default: false });
const emit = defineEmits(['guardado']);
const { enviar } = useRegistrar();
const confirmar = ref(false);
const enviando = ref(false);

watch(open, (v) => {
  if (v) confirmar.value = false;
});

async function quitar() {
  if (!confirmar.value) return (confirmar.value = true);
  enviando.value = true;
  const r = await enviar('DELETE', `/agregados/${props.item.id}`, undefined, { encolar: false, exito: 'Producto quitado del pedido' });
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
        <SheetTitle>Producto agregado</SheetTitle>
        <SheetDescription v-if="item">El {{ fechaLarga(item.fecha) }}</SheetDescription>
      </SheetHeader>
      <div v-if="item" class="space-y-4 px-4 pb-4">
        <div class="rounded-lg bg-muted p-3">
          <p class="font-medium"><span v-if="item.cantidad > 1">{{ item.cantidad }} × </span>{{ item.descripcion }}</p>
          <p class="text-sm text-muted-foreground">
            <span v-if="item.cantidad > 1">{{ soles(item.precioUnitario) }} c/u · </span>subió el saldo en {{ soles(item.monto) }}
          </p>
        </div>
        <Button type="button" variant="destructive" size="lg" class="w-full" :disabled="enviando" @click="quitar">
          {{ confirmar ? 'Sí, quitarlo del pedido' : 'Quitar (se anotó por error)' }}
        </Button>
      </div>
    </SheetContent>
  </Sheet>
</template>
