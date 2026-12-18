<script setup>
// Paginación compacta (cabe en 320 px). v-model = página actual (1..n).
const pagina = defineModel({ type: Number, default: 1 });
defineProps({ total: { type: Number, required: true }, porPagina: { type: Number, required: true } });
</script>

<template>
  <Pagination
    v-if="total > porPagina"
    v-slot="{ page }"
    v-model:page="pagina"
    :total="total"
    :items-per-page="porPagina"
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
