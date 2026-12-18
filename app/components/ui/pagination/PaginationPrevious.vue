<script setup>
import { ChevronLeft } from '@lucide/vue';
import { PaginationPrev } from 'reka-ui';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <PaginationPrev data-slot="pagination-previous" aria-label="Página anterior" :class="cn(buttonVariants({ variant: 'ghost', size: 'icon' }), props.class)">
    <ChevronLeft class="size-5" />
  </PaginationPrev>
</template>
