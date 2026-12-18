<script setup>
import { CircleCheck, CircleAlert, Info } from '@lucide/vue';

const { avisos } = useAviso();
const icono = { ok: CircleCheck, error: CircleAlert, info: Info };
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
    <div
      v-for="a in avisos"
      :key="a.id"
      class="pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg"
      :class="{ 'bg-primary': a.tipo === 'ok', 'bg-destructive': a.tipo === 'error', 'bg-foreground': a.tipo === 'info' }"
    >
      <component :is="icono[a.tipo]" class="mt-0.5 size-4 shrink-0" />
      <span>{{ a.texto }}</span>
    </div>
  </div>
</template>
