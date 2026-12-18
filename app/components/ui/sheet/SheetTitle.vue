<script setup>
import { DialogTitle } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <DialogTitle data-slot="sheet-title" :class="cn('text-foreground text-lg font-semibold', props.class)">
    <slot />
  </DialogTitle>
</template>
