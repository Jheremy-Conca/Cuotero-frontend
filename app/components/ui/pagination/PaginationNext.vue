<script setup>
import { ChevronRight } from '@lucide/vue';
import { PaginationNext } from 'reka-ui';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <PaginationNext data-slot="pagination-next" aria-label="Página siguiente" :class="cn(buttonVariants({ variant: 'ghost', size: 'icon' }), props.class)">
    <ChevronRight class="size-5" />
  </PaginationNext>
</template>
