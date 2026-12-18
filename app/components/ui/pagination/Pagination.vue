<script setup>
import { PaginationRoot } from 'reka-ui';
import { cn } from '@/lib/utils';

// Raíz de la paginación (reka-ui). v-model:page, :total, :items-per-page, :sibling-count pasan tal cual.
const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <PaginationRoot v-slot="slotProps" data-slot="pagination" :class="cn('mx-auto flex w-full justify-center', props.class)">
    <slot v-bind="slotProps" />
  </PaginationRoot>
</template>
