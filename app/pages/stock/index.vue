<script setup>
import { Package, PackagePlus, Search, ChevronRight } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

// Catálogo de productos (fase 1 del stock: todavía sin cantidades)
const q = ref('');
const qLento = refDebounced(q, 300);
const vista = ref('activos'); // activos | archivados
const ruta = computed(() => {
  const params = new URLSearchParams({ activo: vista.value === 'activos' ? 'true' : 'false' });
  if (qLento.value.trim()) params.set('q', qLento.value.trim());
  return `/productos?${params}`;
});
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos(ruta);

const POR_PAGINA = 15;
const pagina = ref(1);
watch([qLento, vista], () => (pagina.value = 1));
const visibles = computed(() => datos.value?.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA) ?? []);
watch(pagina, () => window.scrollTo({ top: 0, behavior: 'smooth' }));

const abrir = ref(false);
const elegido = ref(null);
function nuevo() {
  elegido.value = null;
  abrir.value = true;
}
function editar(p) {
  elegido.value = p;
  abrir.value = true;
}
</script>

<template>
  <div>
    <div class="mb-3 flex items-center justify-between">
      <h1 class="text-2xl font-bold">Stock</h1>
      <Button size="lg" @click="nuevo"><PackagePlus /> Nuevo</Button>
    </div>

    <div class="relative mb-3">
      <Search class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input v-model="q" type="search" placeholder="Buscar producto o categoría" class="pl-10" aria-label="Buscar producto" />
    </div>

    <div class="mb-4 flex gap-2">
      <Button size="sm" :variant="vista === 'activos' ? 'default' : 'outline'" class="rounded-full" @click="vista = 'activos'">En venta</Button>
      <Button size="sm" :variant="vista === 'archivados' ? 'default' : 'outline'" class="rounded-full" @click="vista = 'archivados'">Archivados</Button>
    </div>

    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!datos" @reintentar="recargar" />

    <div v-if="cargando && !datos" class="space-y-2" aria-busy="true">
      <Skeleton v-for="i in 5" :key="i" class="h-16 w-full" />
    </div>
    <EstadoVacio
      v-else-if="datos && !datos.length"
      :icono="Package"
      :titulo="q ? 'No hay productos con ese nombre' : vista === 'activos' ? 'Todavía no tienes productos' : 'No hay productos archivados'"
      :texto="vista === 'activos' && !q ? 'Agrega lo que vendes para elegirlo rápido al crear un pedido.' : ''"
    />
    <template v-else-if="datos">
      <p class="mb-2 text-sm text-muted-foreground">{{ datos.length }} {{ datos.length === 1 ? 'producto' : 'productos' }}</p>
      <ul class="divide-y overflow-hidden rounded-xl border bg-card">
        <li v-for="p in visibles" :key="p.id">
          <button type="button" class="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-accent" @click="editar(p)">
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 font-medium leading-snug">{{ p.nombre }}</p>
              <p class="truncate text-sm text-muted-foreground">
                {{ p.categoria || 'Sin categoría' }}<span v-if="!p.controlaStock"> · a pedido</span>
              </p>
            </div>
            <div class="text-right">
              <p v-if="p.precioCuotas != null" class="font-semibold">{{ soles(p.precioCuotas) }}</p>
              <p v-else class="text-sm text-muted-foreground">Sin precio</p>
              <p v-if="p.precioContado != null" class="text-xs text-muted-foreground">contado {{ soles(p.precioContado) }}</p>
            </div>
            <ChevronRight class="size-4 text-muted-foreground" />
          </button>
        </li>
      </ul>
      <Paginador v-model="pagina" :total="datos.length" :por-pagina="POR_PAGINA" />
    </template>

    <SheetProducto v-model:open="abrir" :producto="elegido" @guardado="recargar" />
  </div>
</template>
