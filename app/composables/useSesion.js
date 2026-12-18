export function useSesion() {
  const { $supabase, $api } = useNuxtApp();
  const email = useState('sesion:email', () => null);

  async function cargar() {
    if (!$supabase) return null;
    const { data } = await $supabase.auth.getSession();
    email.value = data.session?.user?.email ?? null;
    return data.session;
  }

  async function entrar(correo, clave) {
    const { data, error } = await $supabase.auth.signInWithPassword({ email: correo.trim(), password: clave });
    if (error) {
      const msg = /invalid/i.test(error.message) ? 'Correo o contraseña incorrectos' : 'No se pudo iniciar sesión. Revisa tu señal.';
      throw new Error(msg);
    }
    email.value = data.user?.email ?? null;
  }

  async function salir() {
    await $supabase?.auth.signOut();
    $api.limpiarCache();
    email.value = null;
    await navigateTo('/login');
  }

  return { email, cargar, entrar, salir };
}
