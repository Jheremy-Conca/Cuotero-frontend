<script setup>
import { cn } from '@/lib/utils';
import { alertVariants } from '.';

const props = defineProps({
  variant: { type: String, default: undefined },
  class: { type: [String, Array, Object], default: undefined },
});
</script>

<template>
  <div data-slot="alert" :class="cn(alertVariants({ variant }), props.class)" role="alert">
    <slot />
  </div>
</template>
