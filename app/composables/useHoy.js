// "Hoy" en Lima como ref compartido. Si la app queda abierta de un día para otro,
// se actualiza al volver a la app y cada minuto (lo vigila el layout con vigilarHoy).
export function useHoy() {
  return useState('hoy', () => hoyLima());
}

export function vigilarHoy() {
  const hoy = useHoy();
  const revisar = () => {
    const h = hoyLima();
    if (h !== hoy.value) hoy.value = h;
  };
  let intervalo;
  onMounted(() => {
    revisar();
    document.addEventListener('visibilitychange', revisar);
    window.addEventListener('focus', revisar);
    intervalo = setInterval(revisar, 60_000);
  });
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', revisar);
    window.removeEventListener('focus', revisar);
    clearInterval(intervalo);
  });
  return hoy;
}
