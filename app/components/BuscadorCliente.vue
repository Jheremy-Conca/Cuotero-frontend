<script setup>
import { Search, UserPlus, X } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

// Elegir un cliente existente o crear uno nuevo
const cliente = defineModel({ type: Object, default: null });
const { $api } = useNuxtApp();
const q = ref('');
const qLento = refDebounced(q, 250);
const resultados = ref([]);
const crear = ref(false);

watch(qLento, async (t) => {
  if (!t.trim()) return (resultados.value = []);
  try {
    resultados.value = (await $api.get(`/clientes?q=${encodeURIComponent(t.trim())}`)).datos.slice(0, 6);
  } catch {
    resultados.value = [];
  }
});
</script>

<template>
  <div>
    <div v-if="cliente" class="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
      <div>
        <p class="font-semibold">{{ cliente.nombre }}</p>
        <p class="text-sm text-muted-foreground">{{ cliente.zona || 'Sin zona' }}</p>
      </div>
      <Button type="button" variant="ghost" size="icon" aria-label="Cambiar cliente" @click="cliente = null"><X /></Button>
    </div>
    <div v-else class="space-y-2">
      <div class="relative">
        <Search class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input v-model="q" type="search" placeholder="Buscar cliente por nombre" class="pl-10" aria-label="Buscar cliente" />
      </div>
      <ul v-if="resultados.length" class="divide-y overflow-hidden rounded-xl border bg-card">
        <li v-for="c in resultados" :key="c.id">
          <button type="button" class="w-full px-4 py-3 text-left active:bg-accent" @click="cliente = c">
            <span class="font-medium">{{ c.nombre }}</span>
            <span class="text-sm text-muted-foreground"> · {{ c.zona || 'Sin zona' }}</span>
          </button>
        </li>
      </ul>
      <Button type="button" variant="secondary" class="w-full" @click="crear = true">
        <UserPlus /> {{ q.trim() ? `Crear “${q.trim()}”` : 'Cliente nuevo' }}
      </Button>
    </div>
    <SheetCliente v-model:open="crear" :nombre-inicial="q.trim()" @guardado="(c) => (cliente = c)" />
  </div>
</template>
