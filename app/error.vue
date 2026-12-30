<script setup>
// Pantalla de error de la app (reemplaza la de Nuxt: negra, en inglés y sin botones).
// Lo más común: se publicó una versión nueva justo cuando se abría la app. Volver a cargar lo arregla.
// No se muestra el detalle técnico del error.
import { RefreshCw, CalendarCheck } from '@lucide/vue';

const props = defineProps({ error: { type: Object, default: null } });
const noExiste = computed(() => props.error?.statusCode === 404);

function recargar() {
  location.reload();
}
function irACobrar() {
  clearError({ redirect: '/' });
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10 text-center">
    <div class="space-y-2">
      <p class="text-2xl font-bold">{{ noExiste ? 'Esta página no existe' : 'No se pudo abrir esta pantalla' }}</p>
      <p class="text-muted-foreground">
        {{ noExiste ? 'Puede que el enlace esté mal escrito.' : 'Pasa a veces cuando la app se acaba de actualizar o falla la señal. Toca el botón y vuelve a intentar.' }}
      </p>
      <p v-if="!noExiste" class="text-muted-foreground">Los pagos que ya anotaste no se pierden.</p>
    </div>
    <div class="space-y-3">
      <Button v-if="!noExiste" size="lg" class="h-14 w-full text-lg" @click="recargar">
        <RefreshCw class="size-5" /> Volver a cargar
      </Button>
      <Button size="lg" :variant="noExiste ? 'default' : 'outline'" class="h-14 w-full text-lg" @click="irACobrar">
        <CalendarCheck class="size-5" /> Ir a Cobrar
      </Button>
    </div>
  </main>
</template>
