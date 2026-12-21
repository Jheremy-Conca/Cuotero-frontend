// Historial de un pedido como la tarjeta de papel: pagos y productos agregados, el más reciente primero.
// Mismo orden que la API: por fecha; el mismo día, el agregado va antes que los pagos.
export function historialPedido(pagos = [], agregados = []) {
  const movs = [
    ...agregados.map((x) => ({ tipo: 'agregado', orden: 0, ...x })),
    ...pagos.map((x) => ({ tipo: 'pago', orden: 1, ...x })),
  ];
  movs.sort((a, b) => (a.fecha !== b.fecha ? (a.fecha < b.fecha ? -1 : 1) : a.orden - b.orden || a.id - b.id));
  return movs.reverse();
}

// Total de lo agregado después de la venta
export function totalAgregados(agregados = []) {
  return Math.round(agregados.reduce((acc, a) => acc + a.monto, 0) * 100) / 100;
}
