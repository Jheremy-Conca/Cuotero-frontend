<script setup>
import { MoreHorizontal } from '@lucide/vue';
import { PaginationEllipsis } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <PaginationEllipsis data-slot="pagination-ellipsis" :class="cn('flex size-10 items-center justify-center', props.class)">
    <MoreHorizontal class="size-4" />
    <span class="sr-only">Más páginas</span>
  </PaginationEllipsis>
</template>
