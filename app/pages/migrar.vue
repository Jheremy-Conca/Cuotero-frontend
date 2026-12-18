<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold">Migrar tarjeta</h1>
    <p class="mb-5 text-sm text-muted-foreground">Toma la foto, copia el saldo actual y cuándo le toca pagar. Luego archiva la tarjeta de papel.</p>
    <FormPedido migrar @creado="(v) => navigateTo(`/pedidos/${v.id}`)" />
  </div>
</template>
