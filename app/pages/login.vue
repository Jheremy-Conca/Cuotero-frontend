<script setup>
definePageMeta({ layout: 'vacio' });

const { $supabaseConfigurado } = useNuxtApp();
const { entrar } = useSesion();
const correo = ref('');
const clave = ref('');
const error = ref('');
const enviando = ref(false);

async function enviar() {
  error.value = '';
  enviando.value = true;
  try {
    await entrar(correo.value, clave.value);
    await navigateTo('/');
  } catch (e) {
    error.value = e.message;
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <div class="flex flex-1 flex-col justify-center py-10">
    <div class="mb-8 text-center">
      <div class="mx-auto mb-3 flex size-16 items-center justify-center rounded-2xl bg-primary text-3xl font-bold text-primary-foreground">S/</div>
      <h1 class="text-2xl font-bold">Cuotero</h1>
      <p class="text-muted-foreground">Cobranza de Comercial Flores</p>
    </div>

    <Alert v-if="!$supabaseConfigurado" variant="destructive" class="mb-4">
      <AlertTitle>Falta configurar Supabase</AlertTitle>
      <AlertDescription>Define NUXT_PUBLIC_SUPABASE_URL y NUXT_PUBLIC_SUPABASE_ANON_KEY.</AlertDescription>
    </Alert>

    <form class="space-y-4" @submit.prevent="enviar">
      <div class="space-y-2">
        <Label for="correo">Correo</Label>
        <Input id="correo" v-model="correo" type="email" autocomplete="username" inputmode="email" required />
      </div>
      <div class="space-y-2">
        <Label for="clave">Contraseña</Label>
        <Input id="clave" v-model="clave" type="password" autocomplete="current-password" required />
      </div>
      <p v-if="error" class="text-sm font-medium text-destructive" role="alert">{{ error }}</p>
      <Button type="submit" size="xl" class="w-full" :disabled="enviando || !$supabaseConfigurado">
        {{ enviando ? 'Entrando…' : 'Entrar' }}
      </Button>
    </form>
  </div>
</template>
