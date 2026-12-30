<script setup>
// "Foto del saldo" para mandar al cliente: la misma imagen que verá él, con Compartir y Guardar.
// La imagen se arma en el celular (no se guarda en ningún lado ni se manda sola).
import { Share2, Download } from '@lucide/vue';

const props = defineProps({ venta: { type: Object, default: null } });
const open = defineModel('open', { type: Boolean, default: false });
const hoy = useHoy();
const aviso = useAviso();

const url = ref(null);
const archivo = ref(null);
const preparando = ref(false);
const puedeCompartir = ref(false);

function soltar() {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
  archivo.value = null;
}

watch(open, async (abierta) => {
  if (!abierta || !props.venta) return soltar();
  preparando.value = true;
  try {
    const blob = await imagenTarjeta(datosTarjeta(props.venta, hoy.value));
    soltar();
    archivo.value = new File([blob], nombreArchivo(props.venta.cliente?.nombre, hoy.value), { type: 'image/png' });
    url.value = URL.createObjectURL(blob);
    puedeCompartir.value = !!navigator.canShare?.({ files: [archivo.value] });
  } catch {
    aviso.error('No se pudo armar la imagen. Vuelve a intentar.');
    open.value = false;
  } finally {
    preparando.value = false;
  }
});
onBeforeUnmount(soltar);

async function compartir() {
  try {
    await navigator.share({ files: [archivo.value], title: `Saldo de ${props.venta.cliente?.nombre ?? ''}` });
  } catch (e) {
    // Si la persona cierra el menú no es un error
    if (e?.name !== 'AbortError') guardar();
  }
}

function guardar() {
  const a = document.createElement('a');
  a.href = url.value;
  a.download = archivo.value.name;
  a.click();
  aviso.ok('Imagen guardada en Descargas');
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent>
      <SheetHeader>
        <SheetTitle>Saldo para el cliente</SheetTitle>
        <SheetDescription>Así le llega la imagen. Toca "Compartir" y elige WhatsApp o a quién mandarla.</SheetDescription>
      </SheetHeader>
      <div class="space-y-3 px-4 pb-4">
        <Skeleton v-if="preparando || !url" class="h-96 w-full" />
        <img v-else :src="url" alt="Imagen con el saldo del cliente" class="w-full rounded-xl border shadow-sm">
        <!-- Uno debajo del otro: lado a lado "Guardar imagen" no entraba en el celular -->
        <div class="grid gap-2">
          <Button v-if="puedeCompartir" size="lg" class="h-14 text-lg" :disabled="!url" @click="compartir"><Share2 class="size-5" /> Compartir</Button>
          <Button size="lg" :variant="puedeCompartir ? 'outline' : 'default'" class="h-14 text-lg" :disabled="!url" @click="guardar">
            <Download class="size-5" /> Guardar imagen
          </Button>
        </div>
        <p class="text-sm text-muted-foreground">No muestra tus notas, las visitas ni los días de atraso.</p>
      </div>
    </SheetContent>
  </Sheet>
</template>
