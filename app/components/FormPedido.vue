<script setup>
import { Camera, ChevronDown, ImagePlus, Loader2 } from '@lucide/vue';

// Nuevo pedido o migración de una tarjeta de papel ya iniciada (con saldo actual y próximo cobro)
const props = defineProps({ migrar: Boolean, clienteInicial: { type: Object, default: null } });
const emit = defineEmits(['creado']);
const { enviar } = useRegistrar();
const { subir } = useFoto();
const aviso = useAviso();
const hoy = useHoy();

function vacio() {
  return {
    articulo: '',
    precioTotal: '',
    precioContado: '',
    inicial: '',
    cuotaPactada: '',
    fechaVenta: props.migrar ? '' : hoy.value,
    saldoInicial: '',
    primerCobro: '',
    notas: '',
  };
}
// Campos que casi nunca se usan (contado, fecha de venta, primer cobro, notas): plegados en "Más opciones".
// Se abren solos si alguno tiene un error. Al migrar una tarjeta se ven siempre (hacen falta las fechas).
const masOpciones = ref(false);
const verOpciones = computed(() => props.migrar || masOpciones.value || ['fechaVenta', 'primerCobro'].some((k) => err(k)));

const cliente = ref(props.clienteInicial);
watch(() => props.clienteInicial, (c) => c && (cliente.value = c));
const f = reactive(vacio());
// Pedido nuevo: lista de productos. Migrar tarjeta: artículo en texto libre, como en el papel.
const lineas = ref([lineaVacia()]);
const sumaLineas = computed(() => totalLineas(lineas.value));
// Pedido nuevo: el precio total es SIEMPRE la suma de los productos (para cambiarlo, se cambia el precio de cada uno).
// Migrar tarjeta: se escribe a mano, como está en el papel.
const total = computed(() => (props.migrar ? leerMonto(f.precioTotal) : sumaLineas.value || null));
const patron = ref({ frecuencia: 'SEMANAL', diaSemana: diaSemanaIso(hoy.value), diasMes: [] });
const foto = ref(null); // File
const fotoVista = ref('');
const enviando = ref(false);
const intentado = ref(false);

function elegirFoto(e) {
  const archivo = e.target.files?.[0];
  if (!archivo) return;
  foto.value = archivo;
  if (fotoVista.value) URL.revokeObjectURL(fotoVista.value);
  fotoVista.value = URL.createObjectURL(archivo);
}

const errores = computed(() => {
  const e = {};
  const t = total.value;
  const inicial = f.inicial ? leerMonto(f.inicial) : 0;
  if (!cliente.value) e.cliente = 'Elige o crea el cliente';
  if (props.migrar && !f.articulo.trim()) e.articulo = 'Escribe el artículo';
  if (!props.migrar && erroresLineas(lineas.value).some(Boolean)) e.lineas = 'Completa los productos';
  if (!t) e.precioTotal = props.migrar ? 'Precio total mayor a 0' : 'Escribe el precio de los productos';
  if (!leerMonto(f.cuotaPactada)) e.cuotaPactada = 'Cuota mayor a 0';
  if (!f.fechaVenta) e.fechaVenta = 'Fecha de la venta';
  if (inicial == null) e.inicial = 'Monto inválido';
  else if (!props.migrar && t && inicial >= t) e.inicial = 'Debe ser menor al precio total (Cuotero es para ventas a cuotas)';
  if (f.precioContado && leerMonto(f.precioContado) == null) e.precioContado = 'Monto inválido';
  if (props.migrar) {
    const saldo = leerMonto(f.saldoInicial);
    if (!saldo) e.saldoInicial = 'Saldo actual escrito en la tarjeta';
    else if (t && saldo > t) e.saldoInicial = 'No puede ser mayor al precio total';
    if (!f.primerCobro) e.primerCobro = '¿Cuándo le toca pagar?';
  }
  if (f.primerCobro && f.fechaVenta && f.primerCobro < f.fechaVenta) e.primerCobro = 'No puede ser antes de la venta';
  return e;
});

// Cuánto queda debiendo y en cuántas cuotas (para revisar antes de guardar)
const arranque = computed(() => {
  const cuota = leerMonto(f.cuotaPactada);
  if (props.migrar) {
    const debe = leerMonto(f.saldoInicial);
    return debe ? { debe, cuotas: cuota ? Math.ceil(debe / cuota) : null, porCuota: POR_FRECUENCIA[patron.value.frecuencia] } : null;
  }
  return resumenArranque({ total: total.value, inicial: leerMonto(f.inicial) ?? 0, cuota, frecuencia: patron.value.frecuencia });
});

// Lleva la pantalla al primer campo con problema y dice cuál es (en el celular suele quedar fuera de la vista)
const formulario = ref(null);
async function irAlError() {
  await nextTick();
  const el = formulario.value?.querySelector('.text-destructive, [aria-invalid="true"]');
  const texto = formulario.value?.querySelector('p.text-destructive')?.textContent?.trim();
  aviso.error(texto ? `Falta completar: ${texto}` : 'Falta completar un dato: está marcado en rojo');
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function guardar(otra = false) {
  intentado.value = true;
  if (Object.keys(errores.value).length) return irAlError();
  enviando.value = true;
  try {
    let fotoTarjetaUrl = null;
    if (foto.value) {
      try {
        fotoTarjetaUrl = await subir(foto.value);
      } catch (e) {
        aviso.error(e.message);
        return;
      }
    }
    // Cliente nuevo: se crea recién ahora, junto con su primer pedido
    if (cliente.value.nuevo) {
      const { nuevo, ...datosCliente } = cliente.value;
      const c = await enviar('POST', '/clientes', datosCliente, { encolar: false, exito: null });
      if (!c) return;
      cliente.value = c; // si el pedido falla, el reintento usa este cliente (no lo duplica)
    }
    const body = {
      clienteId: cliente.value.id,
      ...(props.migrar ? { articulo: f.articulo.trim() } : { detalles: detallesParaApi(lineas.value) }),
      precioTotal: total.value,
      precioContado: f.precioContado ? leerMonto(f.precioContado) : null,
      inicial: f.inicial ? leerMonto(f.inicial) : 0,
      saldoInicial: props.migrar ? leerMonto(f.saldoInicial) : null,
      cuotaPactada: leerMonto(f.cuotaPactada),
      ...patron.value,
      fechaVenta: f.fechaVenta,
      primerCobro: f.primerCobro || null,
      notas: f.notas.trim() || null,
      fotoTarjetaUrl,
    };
    const r = await enviar('POST', '/ventas', body, { encolar: false, exito: props.migrar ? 'Tarjeta migrada' : 'Pedido creado' });
    if (!r) return;
    if (otra) {
      // Misma tarjeta con otro artículo, o la siguiente tarjeta: se conserva el cliente y el patrón
      Object.assign(f, vacio(), { fechaVenta: f.fechaVenta });
      lineas.value = [lineaVacia()];
      foto.value = null;
      fotoVista.value = '';
      intentado.value = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      emit('creado', r);
    }
  } finally {
    enviando.value = false;
  }
}
const err = (k) => intentado.value && errores.value[k];
</script>

<template>
  <form ref="formulario" class="space-y-5" @submit.prevent="guardar(false)">
    <section v-if="migrar" class="space-y-2">
      <Label>Foto de la tarjeta</Label>
      <label class="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed bg-card text-muted-foreground" :class="fotoVista ? 'p-0' : 'py-8'">
        <img v-if="fotoVista" :src="fotoVista" alt="Vista previa de la tarjeta" class="max-h-64 w-full object-cover">
        <template v-else>
          <Camera class="size-8" />
          <span class="font-medium">Tomar foto de la tarjeta</span>
        </template>
        <input type="file" accept="image/*" capture="environment" class="sr-only" @change="elegirFoto">
      </label>
      <label v-if="fotoVista" class="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary">
        <ImagePlus class="size-4" /> Cambiar foto
        <input type="file" accept="image/*" class="sr-only" @change="elegirFoto">
      </label>
      <p class="text-xs text-muted-foreground">Si la tarjeta tiene varios artículos, crea un pedido por artículo (usa “Guardar y agregar otro”).</p>
    </section>

    <section class="space-y-2">
      <Label>Cliente</Label>
      <BuscadorCliente v-model="cliente" />
      <p v-if="err('cliente')" class="text-sm text-destructive">{{ errores.cliente }}</p>
    </section>

    <section v-if="migrar" class="space-y-1.5">
      <Label for="p-art">Artículo</Label>
      <Input id="p-art" v-model="f.articulo" maxlength="200" placeholder="Ej. Ropero niño 2 puertas" :aria-invalid="!!err('articulo')" />
      <p v-if="err('articulo')" class="text-sm text-destructive">{{ errores.articulo }}</p>
    </section>
    <section v-else class="space-y-2">
      <Label>Productos</Label>
      <LineasPedido v-model="lineas" :intentado="intentado" />
    </section>

    <section class="grid grid-cols-2 gap-3">
      <div v-if="migrar" class="space-y-1.5">
        <Label for="p-total">Precio total (S/)</Label>
        <Input id="p-total" v-model="f.precioTotal" inputmode="decimal" :aria-invalid="!!err('precioTotal')" />
        <p v-if="err('precioTotal')" class="text-sm text-destructive">{{ errores.precioTotal }}</p>
      </div>
      <div v-else class="space-y-1.5">
        <Label>Precio total (S/)</Label>
        <p class="flex h-12 items-center rounded-md border bg-muted px-3 text-lg font-semibold" aria-live="polite">{{ total ? soles(total) : '—' }}</p>
        <p v-if="err('precioTotal')" class="text-sm text-destructive">{{ errores.precioTotal }}</p>
        <p v-else class="text-xs text-muted-foreground">Suma de los productos</p>
      </div>
      <div class="space-y-1.5">
        <Label for="p-cuota">Cuota (S/)</Label>
        <Input id="p-cuota" v-model="f.cuotaPactada" inputmode="decimal" :aria-invalid="!!err('cuotaPactada')" />
        <p v-if="err('cuotaPactada')" class="text-sm text-destructive">{{ errores.cuotaPactada }}</p>
      </div>
      <div v-if="!migrar" class="col-span-2 space-y-1.5">
        <Label for="p-inicial">Inicial (S/)</Label>
        <Input id="p-inicial" v-model="f.inicial" inputmode="decimal" placeholder="0" :aria-invalid="!!err('inicial')" />
        <p v-if="err('inicial')" class="text-sm text-destructive">{{ errores.inicial }}</p>
        <p v-else class="text-xs text-muted-foreground">Lo que dejó hoy al llevarse el producto</p>
      </div>
    </section>

    <section class="space-y-2">
      <Label>¿Cada cuánto paga?</Label>
      <SelectorPatron v-model="patron" />
    </section>

    <button
      v-if="!migrar"
      type="button"
      class="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-left"
      :aria-expanded="verOpciones"
      @click="masOpciones = !masOpciones"
    >
      <span>
        <span class="block font-semibold">Más opciones</span>
        <span class="block text-sm text-muted-foreground">Fecha de venta, primer cobro, precio al contado y notas. Casi nunca hace falta.</span>
      </span>
      <ChevronDown class="size-5 shrink-0 transition-transform" :class="verOpciones && 'rotate-180'" />
    </button>

    <template v-if="verOpciones">
    <section class="space-y-1.5">
      <Label for="p-contado">Precio al contado (opcional)</Label>
      <Input id="p-contado" v-model="f.precioContado" inputmode="decimal" placeholder="Opcional" />
      <p class="text-xs text-muted-foreground">Solo de referencia: no cambia lo que debe</p>
    </section>

    <section class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <Label for="p-fv">Fecha de venta</Label>
        <Input id="p-fv" v-model="f.fechaVenta" type="date" :max="hoy" :aria-invalid="!!err('fechaVenta')" />
        <p v-if="err('fechaVenta')" class="text-sm text-destructive">{{ errores.fechaVenta }}</p>
      </div>
      <div class="space-y-1.5">
        <Label for="p-pc">{{ migrar ? 'Próximo cobro' : 'Primer cobro' }}</Label>
        <Input id="p-pc" v-model="f.primerCobro" type="date" :aria-invalid="!!err('primerCobro')" />
        <p v-if="err('primerCobro')" class="text-sm text-destructive">{{ errores.primerCobro }}</p>
        <p v-else-if="!migrar" class="text-xs text-muted-foreground">Si lo dejas vacío, se cobra en su día de pago</p>
      </div>
    </section>

    <section v-if="migrar" class="space-y-1.5">
      <Label for="p-saldo">Saldo actual (lo último escrito en la tarjeta)</Label>
      <Input id="p-saldo" v-model="f.saldoInicial" inputmode="decimal" class="h-14 text-xl font-semibold" :aria-invalid="!!err('saldoInicial')" />
      <p v-if="err('saldoInicial')" class="text-sm text-destructive">{{ errores.saldoInicial }}</p>
      <p v-else class="text-xs text-muted-foreground">Los pagos anteriores no se copian: el pedido arranca con este saldo.</p>
    </section>

    <section class="space-y-1.5">
      <Label for="p-notas">Notas</Label>
      <Textarea id="p-notas" v-model="f.notas" maxlength="2000" placeholder="Ej. precio a 45 días, referencias de la tarjeta…" />
    </section>
    </template>

    <div v-if="arranque" class="rounded-lg bg-muted px-3 py-2 text-sm" aria-live="polite">
      <p v-if="arranque.error" class="text-destructive">{{ arranque.error }}</p>
      <template v-else>
        <p v-if="!migrar">
          Precio {{ soles(total) }}<span v-if="leerMonto(f.inicial)"> − inicial {{ soles(leerMonto(f.inicial)) }}</span>
          = <strong>debe {{ soles(arranque.debe) }}</strong>
        </p>
        <p v-else>Empieza debiendo <strong>{{ soles(arranque.debe) }}</strong></p>
        <p v-if="arranque.cuotas" class="text-muted-foreground">
          {{ soles(leerMonto(f.cuotaPactada)) }} {{ arranque.porCuota }} · unas {{ arranque.cuotas }} cuotas
        </p>
      </template>
    </div>

    <div class="space-y-2">
      <Button type="submit" size="xl" class="w-full" :disabled="enviando">
        <Loader2 v-if="enviando" class="animate-spin" />
        {{ enviando ? 'Guardando…' : migrar ? 'Guardar tarjeta' : 'Crear pedido' }}
      </Button>
      <Button type="button" variant="outline" size="lg" class="w-full" :disabled="enviando" @click="guardar(true)">
        Guardar y agregar otro
      </Button>
    </div>
  </form>
</template>
