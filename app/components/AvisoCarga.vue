<script setup>
import { CloudOff, CircleAlert } from '@lucide/vue';

// Muestra si los datos vienen de la copia guardada o si hubo error al cargar
const props = defineProps({ error: { type: Object, default: null }, desdeCache: Boolean, guardadoEn: { type: String, default: null }, hayDatos: Boolean });
defineEmits(['reintentar']);

const hora = computed(() =>
  props.guardadoEn ? new Date(props.guardadoEn).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '',
);
</script>

<template>
  <Alert v-if="error && !hayDatos" variant="destructive" class="mb-4">
    <CircleAlert />
    <AlertTitle>No se pudo cargar</AlertTitle>
    <AlertDescription>
      <p>{{ error.message }}</p>
      <Button variant="outline" size="sm" class="mt-2" @click="$emit('reintentar')">Reintentar</Button>
    </AlertDescription>
  </Alert>
  <Alert v-else-if="desdeCache && guardadoEn" variant="warning" class="mb-4">
    <CloudOff />
    <AlertTitle>Mostrando datos guardados</AlertTitle>
    <AlertDescription>
      <p>Del {{ hora }}. Pueden no estar al día.</p>
      <button class="mt-1 text-sm font-semibold underline" @click="$emit('reintentar')">Actualizar</button>
    </AlertDescription>
  </Alert>
</template>
