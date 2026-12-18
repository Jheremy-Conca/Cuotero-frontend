<script setup>
import { cn } from '@/lib/utils';

const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <div data-slot="card" :class="cn('bg-card text-card-foreground flex flex-col gap-4 rounded-xl border py-4 shadow-sm', props.class)">
    <slot />
  </div>
</template>
