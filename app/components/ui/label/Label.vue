<script setup>
import { Label } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps({
  for: { type: String, default: undefined },
  class: { type: [String, Array, Object], default: undefined },
});
</script>

<template>
  <Label
    data-slot="label"
    :for="props.for"
    :class="cn('flex items-center gap-2 text-sm leading-none font-medium select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50', props.class)"
  >
    <slot />
  </Label>
</template>
