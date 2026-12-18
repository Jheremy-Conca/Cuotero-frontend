<script setup>
import { Search, UserPlus, Users, ChevronRight } from '@lucide/vue';
import { refDebounced } from '@vueuse/core';

const q = ref('');
const qLento = refDebounced(q, 300);
const ruta = computed(() => (qLento.value.trim() ? `/clientes?q=${encodeURIComponent(qLento.value.trim())}` : '/clientes'));
const { datos, cargando, error, desdeCache, guardadoEn, recargar } = useDatos(ruta);
const nuevo = ref(false);
</script>

<template>
  <div>
    <div class="mb-3 flex items-center justify-between">
      <h1 class="text-2xl font-bold">Clientes</h1>
      <Button size="lg" @click="nuevo = true"><UserPlus /> Nuevo</Button>
    </div>

    <div class="relative mb-4">
      <Search class="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input v-model="q" type="search" placeholder="Buscar por nombre, teléfono o zona" class="pl-10" aria-label="Buscar cliente" />
    </div>

    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!datos" @reintentar="recargar" />

    <div v-if="!datos && cargando" class="space-y-2">
      <Skeleton v-for="i in 5" :key="i" class="h-16 w-full" />
    </div>
    <EstadoVacio v-else-if="datos && !datos.length" :icono="Users" :titulo="q ? 'No hay clientes con ese nombre' : 'Todavía no tienes clientes'" texto="Crea uno nuevo o migra una tarjeta." />
    <ul v-else-if="datos" class="divide-y overflow-hidden rounded-xl border bg-card">
      <li v-for="c in datos" :key="c.id">
        <NuxtLink :to="`/clientes/${c.id}`" class="flex items-center gap-3 px-4 py-3 active:bg-accent">
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">{{ c.nombre }}</p>
            <p class="truncate text-sm text-muted-foreground">
              {{ c.zona || 'Sin zona' }} · {{ c.pedidosActivos }} {{ c.pedidosActivos === 1 ? 'pedido activo' : 'pedidos activos' }}
            </p>
          </div>
          <div class="text-right">
            <p class="font-semibold" :class="c.deudaTotal > 0 ? '' : 'text-muted-foreground'">{{ soles(c.deudaTotal) }}</p>
            <p class="text-xs text-muted-foreground">debe</p>
          </div>
          <ChevronRight class="size-4 text-muted-foreground" />
        </NuxtLink>
      </li>
    </ul>

    <SheetCliente v-model:open="nuevo" :nombre-inicial="q" @guardado="(c) => navigateTo(`/clientes/${c.id}`)" />
  </div>
</template>
