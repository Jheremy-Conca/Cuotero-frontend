<script setup>
import { ChevronDown, DatabaseBackup, FileDown, FileSpreadsheet, Loader2 } from '@lucide/vue';

// Copias de seguridad: el servidor guarda una cada noche (3:00 a. m.) en un lugar privado.
// Aquí se ve la última, se descargan las anteriores (como Excel para leerla, o el archivo para restaurar)
// o se hace una al momento.
const { $api } = useNuxtApp();
const aviso = useAviso();
const hoy = useHoy();

const copias = ref(null); // null = cargando / sin datos
const error = ref('');
const haciendo = ref(false);
const bajando = ref(''); // "excel:<nombre>" o "json:<nombre>"
const verTodas = ref(false);

const ultima = computed(() => copias.value?.[0] ?? null);
// Si la última copia tiene más de 2 días, algo falló en la copia automática
const atrasada = computed(() => ultima.value && diferenciaDias(hoy.value, ultima.value.fecha) > 2);
const anteriores = computed(() => (copias.value ?? []).slice(0, 10));

const cuando = (c) => `${fechaRelativa(c.fecha, hoy.value)} a las ${c.hora}`;

async function cargar() {
  error.value = '';
  try {
    const { datos } = await $api.enviar('GET', '/copias');
    copias.value = datos.copias;
  } catch (e) {
    error.value = e?.message || 'No se pudo revisar las copias.';
  }
}

function bajar(url) {
  const a = document.createElement('a');
  a.href = url;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
}

async function hacerAhora() {
  if (haciendo.value) return;
  haciendo.value = true;
  try {
    const { datos } = await $api.enviar('POST', '/copias');
    if (datos.url) bajar(datos.url);
    aviso.ok('Copia hecha. Búscala en Descargas y guárdala en tu Drive o correo.');
    await cargar();
  } catch (e) {
    aviso.error(e?.message || 'No se pudo hacer la copia. Intenta de nuevo.');
  } finally {
    haciendo.value = false;
  }
}

// Archivo de la copia (para restaurar)
async function descargar(c) {
  if (bajando.value) return;
  bajando.value = `json:${c.nombre}`;
  try {
    const { datos } = await $api.enviar('GET', `/copias/${encodeURIComponent(c.nombre)}`);
    bajar(datos.url);
  } catch (e) {
    aviso.error(e?.message || 'No se pudo descargar la copia.');
  } finally {
    bajando.value = '';
  }
}

// Excel con las cuentas como estaban el día de esa copia
async function descargarExcel(c) {
  if (bajando.value) return;
  bajando.value = `excel:${c.nombre}`;
  try {
    const { datos } = await $api.enviar('GET', `/copias/${encodeURIComponent(c.nombre)}/respaldo`);
    await descargarExcelRespaldo(datos, `cuotero-copia-${c.fecha}-${c.hora.replace(':', '')}.xlsx`);
    aviso.ok(`Excel del ${fechaMedia(c.fecha)} descargado. Búscalo en Descargas.`);
  } catch (e) {
    aviso.error(e?.message || 'No se pudo armar el Excel de esa copia.');
  } finally {
    bajando.value = '';
  }
}

onMounted(cargar);
</script>

<template>
  <div class="rounded-xl border bg-card p-4">
    <p class="font-semibold">Copia de seguridad</p>
    <p class="mb-3 text-sm text-muted-foreground">
      Todas las noches se guarda sola una copia completa de los datos en un lugar privado. Si algo se borra por error, se puede recuperar.
    </p>

    <Alert v-if="error" variant="destructive" class="mb-3">
      <AlertDescription class="line-clamp-none">{{ error }}</AlertDescription>
    </Alert>
    <Skeleton v-else-if="copias === null" class="mb-3 h-5 w-48" />
    <Alert v-else-if="!ultima" class="mb-3">
      <AlertDescription class="line-clamp-none">Todavía no hay copias. La primera se hará esta noche, o hazla ahora.</AlertDescription>
    </Alert>
    <Alert v-else-if="atrasada" variant="destructive" class="mb-3">
      <AlertDescription class="line-clamp-none">La última copia es del {{ fechaMedia(ultima.fecha) }}. La copia automática no está funcionando: haz una ahora.</AlertDescription>
    </Alert>
    <p v-else class="mb-3 text-sm">
      Última copia: <span class="font-medium">{{ cuando(ultima) }}</span>
    </p>

    <Button size="lg" variant="outline" class="w-full" :disabled="haciendo" @click="hacerAhora">
      <Loader2 v-if="haciendo" class="animate-spin" />
      <DatabaseBackup v-else />
      {{ haciendo ? 'Haciendo la copia…' : 'Hacer y descargar copia ahora' }}
    </Button>

    <template v-if="anteriores.length">
      <button type="button" class="mt-3 flex w-full items-center justify-between py-1 text-sm text-muted-foreground" @click="verTodas = !verTodas">
        Copias guardadas ({{ copias.length }})
        <ChevronDown class="size-4 transition-transform" :class="verTodas && 'rotate-180'" />
      </button>
      <ul v-if="verTodas" class="divide-y text-sm">
        <li v-for="c in anteriores" :key="c.nombre" class="flex items-center gap-1 py-2">
          <span class="flex-1">{{ fechaMedia(c.fecha) }} · {{ c.hora }}</span>
          <Button size="sm" variant="outline" :aria-label="`Excel de la copia del ${fechaMedia(c.fecha)}`" :disabled="!!bajando" @click="descargarExcel(c)">
            <Loader2 v-if="bajando === `excel:${c.nombre}`" class="animate-spin" />
            <FileSpreadsheet v-else />
            Excel
          </Button>
          <Button size="icon" variant="ghost" :aria-label="`Archivo para restaurar del ${fechaMedia(c.fecha)}`" :disabled="!!bajando" @click="descargar(c)">
            <Loader2 v-if="bajando === `json:${c.nombre}`" class="animate-spin" />
            <FileDown v-else />
          </Button>
        </li>
      </ul>
    </template>

    <p class="mt-3 text-xs text-muted-foreground">
      <span class="font-medium">Excel</span>: las cuentas de cada cliente como estaban ese día.
      El otro botón baja el archivo para restaurar. Las fotos de las tarjetas no van en la copia.
    </p>
  </div>
</template>
