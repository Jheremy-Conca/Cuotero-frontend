<script setup>
import { Minus, Package, Plus, Search, Trash2, X } from '@lucide/vue';

// Lista de productos de un pedido: del catálogo o escritos a mano. Cada línea: cantidad y precio unitario.
const lineas = defineModel({ type: Array, required: true });
const props = defineProps({ intentado: Boolean });
const errores = computed(() => erroresLineas(lineas.value));
const total = computed(() => totalLineas(lineas.value));

function elegir(l, p) {
  l.producto = p;
  l.libre = false;
  l.descripcion = '';
  if (!l.precio && p.precioCuotas != null) l.precio = String(p.precioCuotas);
}
function libre(l, texto) {
  l.producto = null;
  l.libre = true;
  l.descripcion = texto;
}
function limpiar(l) {
  l.producto = null;
  l.libre = false;
  l.descripcion = '';
}
function cantidad(l, delta) {
  l.cantidad = Math.min(999, Math.max(1, (l.cantidad || 1) + delta));
}
function agregar() {
  lineas.value.push(lineaVacia());
}
function quitar(i) {
  lineas.value.splice(i, 1);
}
</script>

<template>
  <div class="space-y-3">
    <div v-for="(l, i) in lineas" :key="l.clave" class="space-y-3 rounded-xl border bg-card p-3">
      <div class="flex items-start gap-2">
        <div class="min-w-0 flex-1">
          <div v-if="l.producto" class="flex min-h-12 items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <Package class="size-4 shrink-0 text-muted-foreground" />
            <p class="line-clamp-2 min-w-0 flex-1 font-medium leading-snug">{{ l.producto.nombre }}</p>
            <button type="button" class="rounded-full p-1 text-muted-foreground" aria-label="Cambiar producto" @click="limpiar(l)"><X class="size-4" /></button>
          </div>
          <div v-else-if="l.libre || l.descripcion" class="space-y-1">
            <Input v-model="l.descripcion" maxlength="120" placeholder="Ej. Mueble a medida" :aria-label="`Producto ${i + 1}`" />
            <button type="button" class="inline-flex items-center gap-1 text-sm font-medium text-primary" @click="limpiar(l)"><Search class="size-3.5" /> Buscar en el catálogo</button>
          </div>
          <BuscadorProducto v-else @elegido="(p) => elegir(l, p)" @libre="(t) => libre(l, t)" />
        </div>
        <Button v-if="lineas.length > 1" type="button" variant="ghost" size="icon" :aria-label="`Quitar producto ${i + 1}`" @click="quitar(i)"><Trash2 /></Button>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label :for="`ln-cant-${l.clave}`">Cantidad</Label>
          <div class="flex items-center gap-1">
            <Button type="button" variant="outline" size="icon" aria-label="Uno menos" :disabled="l.cantidad <= 1" @click="cantidad(l, -1)"><Minus /></Button>
            <Input :id="`ln-cant-${l.clave}`" v-model.number="l.cantidad" inputmode="numeric" class="text-center" />
            <Button type="button" variant="outline" size="icon" aria-label="Uno más" @click="cantidad(l, 1)"><Plus /></Button>
          </div>
        </div>
        <div class="space-y-1.5">
          <Label :for="`ln-precio-${l.clave}`">Precio c/u (S/)</Label>
          <Input :id="`ln-precio-${l.clave}`" v-model="l.precio" inputmode="decimal" :aria-invalid="props.intentado && !!errores[i]" />
        </div>
      </div>
      <p v-if="props.intentado && errores[i]" class="text-sm text-destructive">{{ errores[i] }}</p>
    </div>

    <Button type="button" variant="secondary" class="w-full" @click="agregar"><Plus /> Agregar otro producto</Button>
    <p v-if="total && lineas.length > 1" class="text-right text-sm">Suma de productos <strong class="whitespace-nowrap">{{ soles(total) }}</strong></p>
  </div>
</template>
