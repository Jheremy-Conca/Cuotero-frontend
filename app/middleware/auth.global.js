export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/login') return;
  const { cargar } = useSesion();
  const sesion = await cargar();
  if (!sesion) return navigateTo('/login');
});
