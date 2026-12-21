<script setup>
import { Loader2, PackagePlus, Search, Type } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

// Elegir un producto del catálogo (combobox flotante), usar el texto como línea libre
// o agregarlo al catálogo en el momento.
const emit = defineEmits(['elegido', 'libre']);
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
    const r = (await $api.get(`/productos?activo=true&q=${encodeURIComponent(texto)}`)).datos.slice(0, 8);
    if (n === ultima) resultados.value = r;
  } catch {
    if (n === ultima) resultados.value = [];
  } finally {
    if (n === ultima) buscando.value = false;
  }
});

function elegir(p) {
  if (!p) return;
  abierto.value = false;
  q.value = '';
  emit('elegido', p);
}
function libre() {
  const texto = q.value.trim();
  abierto.value = false;
  q.value = '';
  emit('libre', texto);
}
function alCatalogo() {
  abierto.value = false;
  crear.value = true;
}
</script>

<template>
  <div>
    <Combobox v-model:open="abierto" by="id" ignore-filter :reset-search-term-on-blur="false" :open-on-focus="false" @update:model-value="elegir">
      <ComboboxAnchor>
        <Search class="pointer-events-none absolute top-1/2 left-3 z-10 size-5 -translate-y-1/2 text-muted-foreground" />
        <ComboboxInput v-model="q" type="search" placeholder="Buscar producto" class="pl-10" aria-label="Buscar producto" autocomplete="off" />
      </ComboboxAnchor>
      <ComboboxList>
        <div v-if="buscando" class="space-y-1 p-1" aria-live="polite">
          <p class="flex items-center gap-2 px-2 py-1 text-sm text-muted-foreground"><Loader2 class="size-4 animate-spin" /> Buscando…</p>
          <Skeleton v-for="i in 3" :key="i" class="h-11 w-full" />
        </div>
        <template v-else>
          <ComboboxItem v-for="p in resultados" :key="p.id" :value="p" :text-value="p.nombre">
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 font-medium leading-snug">{{ p.nombre }}</p>
              <p class="truncate text-sm text-muted-foreground">
                {{ p.precioCuotas != null ? soles(p.precioCuotas) : 'Sin precio' }}<span v-if="p.categoria"> · {{ p.categoria }}</span><span v-if="!p.controlaStock"> · a pedido</span>
              </p>
            </div>
          </ComboboxItem>
          <p v-if="!resultados.length" class="px-3 py-3 text-center text-sm text-muted-foreground">No hay productos con “{{ q.trim() }}”</p>
          <div class="mt-1 space-y-0.5 border-t pt-1">
            <button type="button" class="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left font-medium text-primary active:bg-accent" @click="alCatalogo">
              <PackagePlus class="size-4 shrink-0" /> <span class="min-w-0 break-words">Agregar al catálogo</span>
            </button>
            <button type="button" class="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm text-muted-foreground active:bg-accent" @click="libre">
              <Type class="size-4 shrink-0" /> <span class="min-w-0 break-words">Solo para este pedido</span>
            </button>
          </div>
        </template>
      </ComboboxList>
    </Combobox>

    <SheetProducto v-model:open="crear" :nombre-inicial="q.trim()" @guardado="elegir" />
  </div>
</template>
