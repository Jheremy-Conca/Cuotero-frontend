<script setup>
import { History } from '@lucide/vue';

const route = useRoute();
const { $api } = useNuxtApp();
const clienteInicial = ref(null);
onMounted(async () => {
  if (route.query.clienteId) {
    try {
      clienteInicial.value = (await $api.get(`/clientes/${route.query.clienteId}`)).datos;
    } catch {
      /* se elige a mano */
    }
  }
});
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold">Nuevo pedido</h1>
    <p class="mb-4 text-sm text-muted-foreground">Una venta a cuotas: uno o varios productos.</p>
    <NuxtLink to="/migrar" class="mb-5 flex items-center gap-3 rounded-xl border bg-card p-3">
      <History class="size-6 text-primary" />
      <span class="flex-1 text-sm"><strong>¿Es una tarjeta de papel ya empezada?</strong><br>Mígrala con su foto y saldo actual.</span>
    </NuxtLink>
    <FormPedido :cliente-inicial="clienteInicial" @creado="(v) => navigateTo(`/pedidos/${v.id}`)" />
  </div>
</template>
