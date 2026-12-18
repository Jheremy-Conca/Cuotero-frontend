// Registros hechos sin señal: se envían solos al volver la conexión.
export function useCola() {
  const { $api } = useNuxtApp();
  const pendientes = useState('cola:pendientes', () => []);
  const fallidos = useState('cola:fallidos', () => []);
  const enLinea = useState('cola:enLinea', () => true);

  function refrescar() {
    pendientes.value = $api.pendientes();
    fallidos.value = $api.fallidos();
  }

  async function procesar() {
    refrescar();
    if (!pendientes.value.length) return null;
    const r = await $api.procesarCola();
    refrescar();
    return r;
  }

  function descartar(id) {
    $api.descartarFallido(id);
    refrescar();
  }

  return { pendientes, fallidos, enLinea, refrescar, procesar, descartar };
}
