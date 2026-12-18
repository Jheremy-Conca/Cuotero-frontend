<script setup>
import { Search, UserPlus, Users, ChevronRight } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

const q = ref('');
const qLento = refDebounced(q, 300);
const ruta = computed(() => (qLento.value.trim() ? `/clientes?q=${encodeURIComponent(qLento.value.trim())}` : '/clientes'));
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos(ruta);

// Paginación en el navegador: la API devuelve la lista completa (un solo cobrador, cientos de clientes)
const POR_PAGINA = 15;
const pagina = ref(1);
watch(qLento, () => (pagina.value = 1));
const visibles = computed(() => datos.value?.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA) ?? []);
watch(pagina, () => window.scrollTo({ top: 0, behavior: 'smooth' }));
</script>

<template>
  <div>
    <div class="mb-3 flex items-center justify-between">
      <h1 class="text-2xl font-bold">Clientes</h1>
      <!-- Un cliente nace con su primer pedido (así nunca queda un cliente "debe S/ 0" vacío) -->
      <Button size="lg" as-child><NuxtLink to="/pedidos/nuevo"><UserPlus /> Nuevo</NuxtLink></Button>
    </div>

    <div class="relative mb-4">
      <Search class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input v-model="q" type="search" placeholder="Buscar por nombre, teléfono o zona" class="pl-10" aria-label="Buscar cliente" />
    </div>

    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!datos" @reintentar="recargar" />

    <div v-if="cargando && (!datos || q !== qLento)" class="space-y-2" aria-busy="true">
      <Skeleton v-for="i in 5" :key="i" class="h-16 w-full" />
    </div>
    <EstadoVacio v-else-if="datos && !datos.length" :icono="Users" :titulo="q ? 'No hay clientes con ese nombre' : 'Todavía no tienes clientes'" texto="Crea un pedido nuevo o migra una tarjeta." />
    <template v-else-if="datos">
      <p class="mb-2 text-sm text-muted-foreground">{{ datos.length }} {{ datos.length === 1 ? 'cliente' : 'clientes' }}</p>
      <ul class="divide-y overflow-hidden rounded-xl border bg-card">
        <li v-for="c in visibles" :key="c.id">
          <NuxtLink :to="`/clientes/${c.id}`" class="flex items-center gap-3 px-4 py-3 active:bg-accent">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ c.nombre }}</p>
              <p class="truncate text-sm text-muted-foreground">
                {{ c.zona || 'Sin zona' }} · {{ c.pedidosActivos }} {{ c.pedidosActivos === 1 ? 'pedido activo' : 'pedidos activos' }}
              </p>
            </div>
            <div class="text-right">
              <template v-if="c.deudaTotal > 0">
                <p class="font-semibold">{{ soles(c.deudaTotal) }}</p>
                <p class="text-xs text-muted-foreground">debe</p>
              </template>
              <p v-else class="text-sm text-muted-foreground">Sin deuda</p>
            </div>
            <ChevronRight class="size-4 text-muted-foreground" />
          </NuxtLink>
        </li>
      </ul>

      <Pagination
        v-if="datos.length > POR_PAGINA"
        v-slot="{ page }"
        v-model:page="pagina"
        :total="datos.length"
        :items-per-page="POR_PAGINA"
        :sibling-count="0"
        show-edges
        class="mt-4"
      >
        <PaginationContent v-slot="{ items }">
          <PaginationPrevious />
          <template v-for="(item, i) in items" :key="i">
            <PaginationItem v-if="item.type === 'page'" :value="item.value" :is-active="item.value === page" />
            <PaginationEllipsis v-else />
          </template>
          <PaginationNext />
        </PaginationContent>
      </Pagination>
    </template>
  </div>
</template>
