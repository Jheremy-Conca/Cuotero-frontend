<script setup>
defineProps({ titulo: { type: String, required: true }, texto: { type: String, default: '' }, icono: { type: [Object, Function], default: null } });
</script>

<template>
  <div class="flex flex-col items-center rounded-xl border border-dashed px-6 py-10 text-center">
    <component :is="icono" v-if="icono" class="mb-3 size-10 text-muted-foreground" />
    <p class="font-semibold">{{ titulo }}</p>
    <p v-if="texto" class="mt-1 text-sm text-muted-foreground">{{ texto }}</p>
    <slot />
  </div>
</template>
