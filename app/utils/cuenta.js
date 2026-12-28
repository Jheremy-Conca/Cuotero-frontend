// La cuenta de un pedido, para que se vea cómo se llega al saldo. Puro, probado.
// El saldo oficial lo da la API; aquí solo se arma el desglose para mostrarlo.

const r2 = (n) => Math.round(n * 100) / 100;

export const POR_FRECUENCIA = { SEMANAL: 'por semana', QUINCENAL: 'por quincena', MENSUAL: 'por mes' };

/**
 * Filas de la cuenta de un pedido (ficha): precio (o saldo al migrar) + agregados − inicial − pagado = saldo.
 * Devuelve { filas: [{ texto, monto, signo }], saldo, cuadra }.
 * `cuadra` es false si el desglose no coincide con el saldo de la API (no debería pasar).
 */
export function cuentaPedido(v) {
  const agregado = r2((v.agregados ?? []).reduce((a, x) => a + (x.monto ?? x.cantidad * x.precioUnitario), 0));
  const pagado = r2((v.pagos ?? []).reduce((a, p) => a + p.monto, 0));
  const filas = [];
  if (v.saldoInicial != null) {
    filas.push({ texto: 'Saldo al pasar la tarjeta', monto: v.saldoInicial, signo: '' });
  } else {
    filas.push({ texto: 'Precio total', monto: v.precioTotal, signo: '' });
  }
  if (agregado) filas.push({ texto: 'Productos agregados', monto: agregado, signo: '+' });
  if (v.saldoInicial == null && v.inicial) filas.push({ texto: 'Inicial (dejó al llevarse)', monto: v.inicial, signo: '−' });
  if (pagado) filas.push({ texto: v.saldoInicial != null ? 'Pagado en Cuotero' : 'Pagado', monto: pagado, signo: '−' });
  const base = v.saldoInicial != null ? v.saldoInicial : v.precioTotal - (v.inicial ?? 0);
  const calculado = r2(base + agregado - pagado);
  const saldo = v.cobro?.saldo ?? calculado;
  return { filas, saldo, cuadra: Math.abs(calculado - saldo) < 0.01 };
}

/**
 * Resumen al crear un pedido: cuánto queda debiendo y en cuántas cuotas.
 * Devuelve null si aún no hay precio.
 */
export function resumenArranque({ total, inicial, cuota, frecuencia }) {
  if (!total) return null;
  const debe = r2(total - (inicial ?? 0));
  if (debe <= 0) return { debe, cuotas: 0, error: 'La inicial cubre todo el precio: Cuotero es para ventas a cuotas' };
  return { debe, cuotas: cuota ? Math.ceil(debe / cuota) : null, porCuota: POR_FRECUENCIA[frecuencia] ?? '' };
}
