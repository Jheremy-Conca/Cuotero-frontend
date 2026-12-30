<script setup>
import { X } from '@lucide/vue';
import { DialogClose, DialogContent, DialogOverlay, DialogPortal } from 'reka-ui';
import { cn } from '@/lib/utils';

defineOptions({ inheritAttrs: false });
const props = defineProps({
  class: { type: [String, Array, Object], default: undefined },
  side: { type: String, default: 'bottom' },
});

// Al abrir NO se pone el cursor en la primera casilla: en el celular eso abre el teclado y tapa el formulario.
// El foco queda en la hoja (para lectores de pantalla); el teclado sale solo cuando la persona toca una casilla.
function sinTeclado(e) {
  e.preventDefault();
  e.target?.focus?.({ preventScroll: true });
}
</script>

<template>
  <DialogPortal>
    <DialogOverlay
      data-slot="sheet-overlay"
      class="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60"
    />
    <DialogContent
      data-slot="sheet-content"
      :class="cn(
        'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-2 shadow-lg transition ease-in-out data-[state=closed]:duration-200 data-[state=open]:duration-300',
        side === 'right' && 'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
        side === 'left' && 'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
        side === 'top' && 'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b',
        side === 'bottom' && 'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-2xl border-t pb-safe',
        props.class)"
      :style="side === 'bottom' ? { bottom: 'var(--teclado, 0px)', maxHeight: 'calc(var(--vv-alto, 100dvh) * 0.92)' } : undefined"
      v-bind="$attrs"
      @open-auto-focus="sinTeclado"
    >
      <slot />
      <DialogClose
        class="ring-offset-background focus:ring-ring absolute top-3 right-3 rounded-full p-2 opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:outline-hidden"
      >
        <X class="size-5" />
        <span class="sr-only">Cerrar</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
