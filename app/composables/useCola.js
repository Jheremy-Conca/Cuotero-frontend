// Registros hechos sin señal: se envían solos al volver la conexión.
export function useCola() {
  const { $api } = useNuxtApp();
  const pendientes = useState('cola:pendientes', () => []);
  const fallidos = useState('cola:fallidos', () => []);
  const enLinea = useState('cola:enLinea', () => true);
  const envios = useState('cola:envios', () => 0); // sube cuando la cola mandó algo (las pantallas recargan)

  function refrescar() {
    pendientes.value = $api.pendientes();
    fallidos.value = $api.fallidos();
  }

  async function procesar() {
    refrescar();
    if (!pendientes.value.length) return null;
    const r = await $api.procesarCola();
    refrescar();
    if (r?.enviados || r?.fallidos) envios.value++;
    return r;
  }

  // Lo que espera señal para un pedido: { pagado: S/ en pagos por enviar, n: registros }
  function deVenta(ventaId) {
    const ruta = new RegExp(`^/ventas/${ventaId}/(pagos|seguimientos)$`);
    const items = pendientes.value.filter((x) => x.metodo === 'POST' && ruta.test(x.ruta));
    const pagado = items.filter((x) => x.ruta.endsWith('/pagos')).reduce((a, x) => a + (Number(x.body?.monto) || 0), 0);
    return { pagado: Math.round(pagado * 100) / 100, n: items.length };
  }

  function descartar(id) {
    $api.descartarFallido(id);
    refrescar();
  }

  return { pendientes, fallidos, enLinea, envios, refrescar, procesar, descartar, deVenta };
}
