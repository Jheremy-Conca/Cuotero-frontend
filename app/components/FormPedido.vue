<script setup>
import { Camera, ImagePlus, Loader2 } from '@lucide/vue';

// Nuevo pedido o migración de una tarjeta de papel ya iniciada (con saldo actual y próximo cobro)
const props = defineProps({ migrar: Boolean, clienteInicial: { type: Object, default: null } });
const emit = defineEmits(['creado']);
const { enviar } = useRegistrar();
const { subir } = useFoto();
const aviso = useAviso();
const hoy = hoyLima();

function vacio() {
  return {
    articulo: '',
    precioTotal: '',
    precioContado: '',
    inicial: '',
    cuotaPactada: '',
    fechaVenta: props.migrar ? '' : hoy,
    saldoInicial: '',
    primerCobro: '',
    notas: '',
  };
}
const cliente = ref(props.clienteInicial);
watch(() => props.clienteInicial, (c) => c && (cliente.value = c));
const f = reactive(vacio());
// Pedido nuevo: lista de productos. Migrar tarjeta: artículo en texto libre, como en el papel.
const lineas = ref([lineaVacia()]);
const sumaLineas = computed(() => totalLineas(lineas.value));
const totalEditado = ref(false); // el precio total sigue a la suma hasta que el usuario lo cambie
watch(sumaLineas, (t) => {
  if (!props.migrar && !totalEditado.value) f.precioTotal = t ? String(t) : '';
});
function editarTotal(valor) {
  f.precioTotal = valor;
  totalEditado.value = leerMonto(valor) !== sumaLineas.value;
}
const patron = ref({ frecuencia: 'SEMANAL', diaSemana: diaSemanaIso(hoy), diasMes: [] });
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
  const total = leerMonto(f.precioTotal);
  if (!cliente.value) e.cliente = 'Elige o crea el cliente';
  if (props.migrar && !f.articulo.trim()) e.articulo = 'Escribe el artículo';
  if (!props.migrar && erroresLineas(lineas.value).some(Boolean)) e.lineas = 'Completa los productos';
  if (!total) e.precioTotal = 'Precio total mayor a 0';
  if (!leerMonto(f.cuotaPactada)) e.cuotaPactada = 'Cuota mayor a 0';
  if (!f.fechaVenta) e.fechaVenta = 'Fecha de la venta';
  if (f.inicial && leerMonto(f.inicial) == null) e.inicial = 'Monto inválido';
  if (f.precioContado && leerMonto(f.precioContado) == null) e.precioContado = 'Monto inválido';
  if (props.migrar) {
    const saldo = leerMonto(f.saldoInicial);
    if (!saldo) e.saldoInicial = 'Saldo actual escrito en la tarjeta';
    else if (total && saldo > total) e.saldoInicial = 'No puede ser mayor al precio total';
    if (!f.primerCobro) e.primerCobro = '¿Cuándo le toca pagar?';
  }
  if (f.primerCobro && f.fechaVenta && f.primerCobro < f.fechaVenta) e.primerCobro = 'No puede ser antes de la venta';
  return e;
});

const saldoArranque = computed(() => {
  if (props.migrar) return leerMonto(f.saldoInicial);
  const t = leerMonto(f.precioTotal);
  return t ? t - (leerMonto(f.inicial) ?? 0) : null;
});

async function guardar(otra = false) {
  intentado.value = true;
  if (Object.keys(errores.value).length) return aviso.error('Revisa los campos marcados');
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
      precioTotal: leerMonto(f.precioTotal),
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
      totalEditado.value = false;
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
  <form class="space-y-5" @submit.prevent="guardar(false)">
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
      <div class="space-y-1.5">
        <Label for="p-total">Precio total (S/)</Label>
        <Input id="p-total" :model-value="f.precioTotal" inputmode="decimal" :aria-invalid="!!err('precioTotal')" @update:model-value="editarTotal" />
        <p v-if="err('precioTotal')" class="text-sm text-destructive">{{ errores.precioTotal }}</p>
        <button v-else-if="!migrar && totalEditado && sumaLineas" type="button" class="text-left text-xs text-primary" @click="editarTotal(String(sumaLineas))">
          Suma de productos {{ soles(sumaLineas) }} · usar
        </button>
      </div>
      <div class="space-y-1.5">
        <Label for="p-cuota">Cuota (S/)</Label>
        <Input id="p-cuota" v-model="f.cuotaPactada" inputmode="decimal" :aria-invalid="!!err('cuotaPactada')" />
        <p v-if="err('cuotaPactada')" class="text-sm text-destructive">{{ errores.cuotaPactada }}</p>
      </div>
      <div v-if="!migrar" class="space-y-1.5">
        <Label for="p-inicial">Inicial (S/)</Label>
        <Input id="p-inicial" v-model="f.inicial" inputmode="decimal" placeholder="0" />
      </div>
      <div class="space-y-1.5">
        <Label for="p-contado">Precio contado</Label>
        <Input id="p-contado" v-model="f.precioContado" inputmode="decimal" placeholder="Opcional" />
      </div>
    </section>

    <section class="space-y-2">
      <Label>Día de cobro (COB)</Label>
      <SelectorPatron v-model="patron" />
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
        <p v-else-if="!migrar" class="text-xs text-muted-foreground">Vacío = según el día de cobro</p>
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

    <p v-if="saldoArranque" class="rounded-lg bg-muted px-3 py-2 text-sm">
      Empieza con saldo <strong>{{ soles(saldoArranque) }}</strong>
      <span v-if="leerMonto(f.cuotaPactada)"> · ~{{ Math.ceil(saldoArranque / leerMonto(f.cuotaPactada)) }} cuotas</span>
    </p>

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
