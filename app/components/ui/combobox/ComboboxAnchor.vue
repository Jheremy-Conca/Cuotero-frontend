<script setup>
import { ComboboxAnchor } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <ComboboxAnchor data-slot="combobox-anchor" :class="cn('relative w-full', props.class)">
    <slot />
  </ComboboxAnchor>
</template>
