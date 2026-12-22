<script setup>
import { FileSpreadsheet, Loader2 } from '@lucide/vue';

// Descarga todo (clientes, pedidos, pagos, agregados, seguimientos, productos) en un Excel.
// Pide los datos frescos a la API: sin señal no hay respaldo (no se usa la copia guardada).
const { $api } = useNuxtApp();
const aviso = useAviso();
const descargando = ref(false);

async function descargar() {
  if (descargando.value) return;
  descargando.value = true;
  try {
    const [{ datos }, { crearXlsx }] = await Promise.all([$api.enviar('GET', '/respaldo'), import('~/utils/excel.js')]);
    const blob = new Blob([crearXlsx(hojasRespaldo(datos))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreRespaldo(datos.fecha);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    aviso.ok('Respaldo descargado. Búscalo en Descargas.');
  } catch (e) {
    aviso.error(e?.message || 'No se pudo descargar el respaldo. Intenta de nuevo.');
  } finally {
    descargando.value = false;
  }
}
</script>

<template>
  <div class="rounded-xl border bg-card p-4">
    <p class="font-semibold">Respaldo en Excel</p>
    <p class="mb-3 text-sm text-muted-foreground">Clientes, pedidos, pagos y productos en un archivo. Guárdalo de vez en cuando.</p>
    <Button size="lg" variant="outline" class="w-full" :disabled="descargando" @click="descargar">
      <Loader2 v-if="descargando" class="animate-spin" />
      <FileSpreadsheet v-else />
      {{ descargando ? 'Preparando…' : 'Descargar Excel' }}
    </Button>
  </div>
</template>
