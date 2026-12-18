<script setup>
import { ComboboxEmpty } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <ComboboxEmpty data-slot="combobox-empty" :class="cn('px-3 py-4 text-center text-sm text-muted-foreground', props.class)">
    <slot />
  </ComboboxEmpty>
</template>
