<script setup>
import { PaginationList } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <PaginationList v-slot="slotProps" data-slot="pagination-content" :class="cn('flex flex-row items-center gap-1', props.class)">
    <slot v-bind="slotProps" />
  </PaginationList>
</template>
