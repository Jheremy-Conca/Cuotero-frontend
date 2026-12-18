<script setup>
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <div data-slot="sheet-header" :class="cn('flex flex-col gap-1 p-4 pr-12', props.class)">
    <slot />
  </div>
</template>
