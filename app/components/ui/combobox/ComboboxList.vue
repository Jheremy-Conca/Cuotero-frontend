<script setup>
import { ComboboxContent, ComboboxPortal, ComboboxViewport } from 'reka-ui';
import { cn } from '@/lib/utils';

// Lista flotante: se dibuja ENCIMA del contenido (portal + popper), no lo empuja hacia abajo
defineOptions({ inheritAttrs: false });
const props = defineProps({ class: { type: [String, Array, Object], default: undefined } });
</script>

<template>
  <ComboboxPortal>
    <ComboboxContent
      data-slot="combobox-list"
      position="popper"
      :side-offset="6"
      :body-lock="false"
      v-bind="$attrs"
      :class="cn(
        'bg-popover text-popover-foreground z-50 w-(--reka-combobox-trigger-width) overflow-hidden rounded-xl border shadow-lg',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[side=bottom]:slide-in-from-top-2',
        props.class,
      )"
    >
      <ComboboxViewport class="max-h-[min(18rem,var(--reka-combobox-content-available-height))] p-1">
        <slot />
      </ComboboxViewport>
    </ComboboxContent>
  </ComboboxPortal>
</template>
