<script setup>
import { PaginationListItem } from 'reka-ui';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

const props = defineProps({
  value: { type: Number, required: true },
  isActive: Boolean,
  class: { type: [String, Array, Object], default: undefined },
});
</script>

<template>
  <PaginationListItem
    data-slot="pagination-item"
    :value="value"
    :aria-label="`Página ${value}`"
    :class="cn(buttonVariants({ variant: isActive ? 'outline' : 'ghost', size: 'icon' }), isActive && 'border-primary font-bold', props.class)"
  >
    <slot>{{ value }}</slot>
  </PaginationListItem>
</template>
