<script setup>
import { ComboboxItem } from 'reka-ui';
import { cn } from '@/lib/utils';

defineOptions({ inheritAttrs: false });
const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <ComboboxItem
    data-slot="combobox-item"
    v-bind="$attrs"
    :class="cn(
      'flex w-full cursor-default items-center gap-2 rounded-lg px-3 py-3 text-left outline-none select-none',
      'data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50',
      props.class,
    )"
  >
    <slot />
  </ComboboxItem>
</template>
