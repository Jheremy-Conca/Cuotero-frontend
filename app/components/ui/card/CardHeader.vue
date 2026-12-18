<script setup>
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <div data-slot="card-header" :class="cn('grid auto-rows-min items-start gap-1.5 px-4', props.class)">
    <slot />
  </div>
</template>
