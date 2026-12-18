<script setup>
import { Loader2, Search, UserPlus, X } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

// Elegir un cliente existente (combobox flotante) o preparar uno nuevo.
// Un cliente nuevo NO se guarda aquí: queda como { nuevo: true, ... } y se crea junto con el pedido.
const cliente = defineModel({ type: Object, default: null });
const { $api } = useNuxtApp();
const q = ref('');
const qLento = refDebounced(q, 250);
const resultados = ref([]);
const buscando = ref(false);
const abierto = ref(false);
const crear = ref(false);
let ultima = 0;

watch(q, (t) => {
  abierto.value = !!t.trim();
  if (t.trim()) buscando.value = true;
});
watch(qLento, async (t) => {
  const texto = t.trim();
  if (!texto) {
    resultados.value = [];
    buscando.value = false;
    return;
  }
  const n = ++ultima;
  try {
    const r = (await $api.get(`/clientes?q=${encodeURIComponent(texto)}`)).datos.slice(0, 8);
    if (n === ultima) resultados.value = r;
  } catch {
    if (n === ultima) resultados.value = [];
  } finally {
    if (n === ultima) buscando.value = false;
  }
});

function elegir(c) {
  if (!c) return;
  cliente.value = c;
  abierto.value = false;
  q.value = '';
}
function nuevo() {
  abierto.value = false;
  crear.value = true;
}
</script>

<template>
  <div>
    <div v-if="cliente" class="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
      <div class="min-w-0">
        <p class="truncate font-semibold">{{ cliente.nombre }}</p>
        <p class="text-sm text-muted-foreground">
          <template v-if="cliente.nuevo">Cliente nuevo · se guarda con el pedido</template>
          <template v-else>{{ cliente.zona || 'Sin zona' }}</template>
        </p>
      </div>
      <div class="flex shrink-0">
        <Button v-if="cliente.nuevo" type="button" variant="ghost" size="sm" @click="crear = true">Editar</Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Cambiar cliente" @click="cliente = null"><X /></Button>
      </div>
    </div>

    <div v-else class="space-y-2">
      <Combobox v-model:open="abierto" by="id" ignore-filter :reset-search-term-on-blur="false" :open-on-focus="false" @update:model-value="elegir">
        <ComboboxAnchor>
          <Search class="pointer-events-none absolute top-1/2 left-3 z-10 size-5 -translate-y-1/2 text-muted-foreground" />
          <ComboboxInput v-model="q" type="search" placeholder="Buscar cliente por nombre" class="pl-10" aria-label="Buscar cliente" autocomplete="off" />
        </ComboboxAnchor>
        <ComboboxList>
          <div v-if="buscando" class="space-y-1 p-1" aria-live="polite">
            <p class="flex items-center gap-2 px-2 py-1 text-sm text-muted-foreground"><Loader2 class="size-4 animate-spin" /> Buscando…</p>
            <Skeleton v-for="i in 3" :key="i" class="h-11 w-full" />
          </div>
          <template v-else>
            <ComboboxItem v-for="c in resultados" :key="c.id" :value="c" :text-value="c.nombre">
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium">{{ c.nombre }}</p>
                <p class="truncate text-sm text-muted-foreground">
                  {{ c.zona || 'Sin zona' }} · {{ c.deudaTotal > 0 ? `debe ${soles(c.deudaTotal)}` : 'sin deuda' }}
                </p>
              </div>
            </ComboboxItem>
            <p v-if="!resultados.length" class="px-3 py-3 text-center text-sm text-muted-foreground">No hay clientes con “{{ q.trim() }}”</p>
            <div class="mt-1 border-t pt-1">
              <button type="button" class="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left font-medium text-primary active:bg-accent" @click="nuevo">
                <UserPlus class="size-4" /> Crear “{{ q.trim() }}”
              </button>
            </div>
          </template>
        </ComboboxList>
      </Combobox>
      <Button type="button" variant="secondary" class="w-full" @click="nuevo">
        <UserPlus /> Cliente nuevo
      </Button>
    </div>

    <SheetCliente v-model:open="crear" diferido :cliente="cliente?.nuevo ? cliente : null" :nombre-inicial="q.trim()" @guardado="elegir" />
  </div>
</template>
