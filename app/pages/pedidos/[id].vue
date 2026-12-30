<script setup>
import { ArrowLeft, Pencil, ImageOff, CircleAlert, PackagePlus, CloudUpload, Share2 } from '@lucide/vue';

const route = useRoute();
const { datos: v, cargando, error, desdeCache, guardadoEn, recargar } = useDatos(() => `/ventas/${route.params.id}`);
const hoy = useHoy();

const abrirPago = ref(false);
const abrirSeg = ref(false);
const editar = ref(false);
const corregir = ref(false);
const corregirTipo = ref('pago');
const corregirItem = ref(null);
const verFoto = ref(false);
const agregar = ref(false);
const verSaldo = ref(false);
const verAgregado = ref(false);
const agregadoElegido = ref(null);

const { deVenta } = useCola();
const pendiente = computed(() => (v.value ? deVenta(v.value.id).pagado : 0));
const pedidoAccion = computed(
  () => v.value && { ventaId: v.value.id, articulo: v.value.articulo, saldo: Math.round((v.value.cobro.saldo - pendiente.value) * 100) / 100, cuotaPactada: v.value.cuotaPactada, cliente: v.value.cliente },
);
const saldoArranque = computed(() => (v.value ? (v.value.saldoInicial ?? v.value.precioTotal - v.value.inicial) : 0));
const historial = computed(() => historialPedido(v.value?.pagos, v.value?.agregados));
const cuenta = computed(() => (v.value ? cuentaPedido(v.value) : null));
const segsRecientes = computed(() => [...(v.value?.seguimientos ?? [])].reverse());

function abrirAgregado(a) {
  agregadoElegido.value = a;
  verAgregado.value = true;
}

function abrirCorregir(tipo, item) {
  corregirTipo.value = tipo;
  corregirItem.value = item;
  corregir.value = true;
}

const lineaCobro = computed(() => {
  const c = v.value?.cobro;
  if (!c?.proximoCobro) return null;
  if (c.categoria === 'atrasado') {
    const desde = c.origen === 'promesa' ? 'prometió pagar' : 'le tocaba';
    return { clase: 'text-destructive', texto: `${textoAtraso(c.diasAtraso)} (${desde} el ${fechaCorta(c.proximoCobro)})` };
  }
  if (c.origen === 'promesa') return { clase: 'text-warning', texto: `Prometió pagar ${fechaRelativa(c.proximoCobro, hoy.value)}` };
  return { clase: 'text-primary', texto: `Le toca pagar ${fechaRelativa(c.proximoCobro, hoy.value)}` };
});
</script>

<template>
  <div>
    <NuxtLink v-if="v" :to="`/clientes/${v.cliente.id}`" class="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft class="size-4" /> {{ v.cliente.nombre }}</NuxtLink>
    <AvisoCarga :error="error" :desde-cache="desdeCache" :guardado-en="guardadoEn" :hay-datos="!!v" @reintentar="recargar" />
    <Skeleton v-if="!v && cargando" class="h-64 w-full" />

    <template v-if="v">
      <div class="mb-3">
        <h1 class="text-xl leading-tight font-bold">{{ v.articulo }}</h1>
        <p class="text-sm text-muted-foreground">{{ textoPago(v) }}</p>
      </div>

      <ul v-if="v.detalles?.length > 1 || v.detalles?.[0]?.cantidad > 1" class="mb-4 divide-y overflow-hidden rounded-xl border bg-card text-sm">
        <li v-for="d in v.detalles" :key="d.id" class="flex items-center justify-between gap-3 px-4 py-2.5">
          <span class="min-w-0 truncate"><span v-if="d.cantidad > 1" class="font-semibold">{{ d.cantidad }} × </span>{{ d.descripcion }}</span>
          <span class="shrink-0 text-muted-foreground">{{ soles(d.cantidad * d.precioUnitario) }}</span>
        </li>
      </ul>

      <Card class="mb-4 gap-2 py-4">
        <CardContent class="space-y-1">
          <div class="flex items-end justify-between">
            <div>
              <p class="text-sm text-muted-foreground">{{ v.estado === 'ACTIVA' ? 'Le falta pagar' : 'Saldo' }}</p>
              <p class="text-3xl font-bold">{{ soles(v.cobro.saldo) }}</p>
            </div>
            <Badge v-if="v.estado !== 'ACTIVA'" :variant="v.estado === 'PAGADA' ? 'default' : 'outline'">{{ ESTADOS[v.estado] }}</Badge>
          </div>
          <p v-if="lineaCobro" class="flex items-center gap-1 font-medium" :class="lineaCobro.clase">
            <CircleAlert v-if="v.cobro.categoria === 'atrasado'" class="size-4" />{{ lineaCobro.texto }}
          </p>
          <p v-if="v.cobro.promesa?.nota" class="text-sm text-muted-foreground">“{{ v.cobro.promesa.nota }}”</p>
          <p v-if="pendiente" class="flex items-center gap-1 rounded-md bg-warning/15 px-2 py-1 text-sm font-medium">
            <CloudUpload class="size-4" /> Pagó {{ soles(pendiente) }} · por enviar (sin señal)
          </p>
        </CardContent>
        <CardFooter v-if="v.estado === 'ACTIVA'" class="grid grid-cols-2 gap-2">
          <Button size="lg" :disabled="pedidoAccion.saldo <= 0" @click="abrirPago = true">Pagó</Button>
          <Button size="lg" variant="outline" @click="abrirSeg = true">No pagó</Button>
        </CardFooter>
      </Card>

      <!-- Cuando el cliente pide "una foto de su saldo" (antes se le mostraba la tarjeta de papel) -->
      <template v-if="v.estado !== 'RECOGIDA'">
        <Button variant="outline" size="lg" class="mb-1 h-auto w-full justify-start py-3 text-left whitespace-normal" :disabled="!!pendiente || desdeCache" @click="verSaldo = true">
          <Share2 />
          <span><span class="block">Mandar su saldo al cliente</span><span class="block text-sm font-normal text-muted-foreground">Una imagen con lo que pagó y lo que le falta</span></span>
        </Button>
        <p v-if="pendiente || desdeCache" class="mb-4 text-sm text-muted-foreground">
          {{ pendiente ? 'Espera a que se envíe el pago para que salga el saldo correcto.' : 'Sin señal: espera a tener internet para que salga el saldo al día.' }}
        </p>
        <div v-else class="mb-4" />
      </template>

      <!-- Como la tarjeta de papel: fecha · cuota · saldo -->
      <h2 class="mb-2 text-lg font-bold">Pagos</h2>
      <div class="mb-1 overflow-hidden rounded-xl border bg-card">
        <div class="grid grid-cols-3 border-b bg-muted px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          <span>Fecha</span><span class="text-right">Pagó</span><span class="text-right">Le falta</span>
        </div>
        <template v-for="p in historial" :key="`${p.tipo}-${p.id}`">
          <button
            v-if="p.tipo === 'pago'"
            class="grid w-full grid-cols-3 items-center border-b px-4 py-2.5 text-left last:border-b-0 active:bg-accent"
            @click="abrirCorregir('pago', p)"
          >
            <span>{{ fechaTarjeta(p.fecha) }}</span>
            <span class="text-right" :class="p.menorACuota && 'text-warning'">{{ solesCorto(p.monto) }}</span>
            <span class="text-right font-semibold">{{ solesCorto(p.saldoDespues) }}</span>
            <span v-if="p.nota" class="col-span-3 text-xs text-muted-foreground">{{ p.nota }}</span>
          </button>
          <!-- Producto agregado: sube el saldo (en la tarjeta: "Saldo cubrecama") -->
          <button
            v-else
            class="grid w-full grid-cols-3 items-center border-b bg-primary/5 px-4 py-2.5 text-left last:border-b-0 active:bg-accent"
            @click="abrirAgregado(p)"
          >
            <span>{{ fechaTarjeta(p.fecha) }}</span>
            <span class="text-right font-medium text-primary">+ {{ solesCorto(p.monto) }}</span>
            <span class="text-right font-semibold">{{ solesCorto(p.saldoDespues) }}</span>
            <span class="col-span-3 text-xs text-primary">Se agregó: <span v-if="p.cantidad > 1">{{ p.cantidad }} × </span>{{ p.descripcion }}</span>
          </button>
        </template>
        <div class="grid grid-cols-3 px-4 py-2.5 text-sm text-muted-foreground">
          <span>{{ fechaTarjeta(v.fechaVenta) }}</span>
          <span class="text-right">{{ v.saldoInicial != null ? 'migrada' : v.inicial ? `inicial ${solesCorto(v.inicial)}` : 'venta' }}</span>
          <span class="text-right">{{ solesCorto(saldoArranque) }}</span>
        </div>
      </div>
      <p class="mb-4 text-xs text-muted-foreground">Toca un pago para corregirlo.</p>

      <!-- La cuenta completa: cómo se llega al saldo -->
      <h2 class="mb-2 text-lg font-bold">Cuenta</h2>
      <div class="mb-6 overflow-hidden rounded-xl border bg-card text-sm">
        <div v-for="fila in cuenta.filas" :key="fila.texto" class="flex items-center justify-between border-b px-4 py-2.5">
          <span>{{ fila.texto }}</span>
          <span class="tabular-nums" :class="fila.signo === '−' ? 'text-primary' : fila.signo === '+' ? 'text-warning' : ''">
            {{ fila.signo }} {{ soles(fila.monto) }}
          </span>
        </div>
        <div class="flex items-center justify-between bg-muted px-4 py-2.5 font-bold">
          <span>Debe</span><span class="tabular-nums">{{ soles(cuenta.saldo) }}</span>
        </div>
        <p v-if="v.precioContado" class="border-t px-4 py-2 text-xs text-muted-foreground">
          Precio al contado (referencia): {{ soles(v.precioContado) }}
        </p>
      </div>

      <h2 class="mb-2 text-lg font-bold">Visitas sin pago</h2>
      <EstadoVacio v-if="!segsRecientes.length" titulo="Ninguna todavía" texto="Cuando vayas a cobrar y no pague, aquí queda anotado lo que dijo." class="mb-6" />
      <ol v-else class="mb-6 border-l-2 pl-4">
        <li v-for="s in segsRecientes" :key="s.id" class="relative mb-3">
          <span class="absolute top-1.5 -left-[23px] size-3 rounded-full border-2 border-background" :class="s.resultado === 'PROMETIO_PAGO' ? 'bg-warning' : 'bg-muted-foreground'" />
          <button class="text-left" @click="abrirCorregir('seguimiento', s)">
            <p class="font-medium">{{ fechaMedia(s.fecha) }} · {{ RESULTADOS[s.resultado] }}<span v-if="s.fechaPromesa"> para el {{ fechaCorta(s.fechaPromesa) }}</span></p>
            <p v-if="s.nota" class="text-sm text-muted-foreground">{{ s.nota }}</p>
          </button>
        </li>
      </ol>

      <h2 class="mb-2 text-lg font-bold">Tarjeta original</h2>
      <button v-if="v.fotoUrl" class="mb-6 block w-full overflow-hidden rounded-xl border" @click="verFoto = true">
        <img :src="v.fotoUrl" alt="Foto de la tarjeta de papel" class="max-h-72 w-full object-cover" loading="lazy">
      </button>
      <EstadoVacio v-else :icono="ImageOff" titulo="Sin foto" :texto="v.fotoTarjetaUrl ? 'La foto no se pudo cargar (sin señal).' : 'Este pedido no tiene foto de tarjeta.'" class="mb-6" />

      <p v-if="v.notas" class="mb-6 rounded-lg bg-muted p-3 text-sm whitespace-pre-line">{{ v.notas }}</p>

      <!-- Abajo y aparte: no se tocan por error al cobrar -->
      <h2 class="mb-2 text-lg font-bold">Otras acciones</h2>
      <div class="mb-6 grid gap-2">
        <Button v-if="v.estado !== 'RECOGIDA'" variant="outline" size="lg" class="h-auto justify-start py-3 text-left whitespace-normal" @click="agregar = true">
          <PackagePlus />
          <span><span class="block">Agregar producto</span><span class="block text-sm font-normal text-muted-foreground">Se llevó otra cosa y se suma a este pedido</span></span>
        </Button>
        <Button variant="outline" size="lg" class="h-auto justify-start py-3 text-left whitespace-normal" @click="editar = true">
          <Pencil />
          <span><span class="block">Corregir datos del pedido</span><span class="block text-sm font-normal text-muted-foreground">Cuota, día de pago, precio o si se recogió</span></span>
        </Button>
      </div>

      <SheetPago v-model:open="abrirPago" :pedido="pedidoAccion" @registrado="recargar" />
      <SheetSeguimiento v-model:open="abrirSeg" :pedido="pedidoAccion" @registrado="recargar" />
      <SheetEditarPedido v-model:open="editar" :venta="v" @guardado="recargar" />
      <SheetAgregarProducto v-model:open="agregar" :venta="v" @guardado="recargar" />
      <SheetSaldoCliente v-model:open="verSaldo" :venta="v" />
      <SheetAgregado v-model:open="verAgregado" :item="agregadoElegido" @guardado="recargar" />
      <SheetCorregir v-model:open="corregir" :tipo="corregirTipo" :item="corregirItem" @guardado="recargar" />

      <Sheet v-model:open="verFoto">
        <SheetContent side="top" class="h-dvh max-h-dvh bg-black p-0">
          <SheetTitle class="sr-only">Foto de la tarjeta</SheetTitle>
          <img :src="v.fotoUrl" alt="Foto de la tarjeta de papel" class="h-full w-full object-contain">
        </SheetContent>
      </Sheet>
    </template>
  </div>
</template>
