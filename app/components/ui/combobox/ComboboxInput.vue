<script setup>
import { ComboboxInput } from 'reka-ui';
import { cn } from '@/lib/utils';

defineOptions({ inheritAttrs: false });
const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
const modelValue = defineModel({ type: String, default: '' });
</script>

<template>
  <ComboboxInput
    v-model="modelValue"
    data-slot="combobox-input"
    v-bind="$attrs"
    :class="cn(
      'placeholder:text-muted-foreground border-input h-12 w-full min-w-0 rounded-lg border bg-card px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none',
      'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 disabled:opacity-50',
      props.class,
    )"
  />
</template>
