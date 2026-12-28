import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuentaPedido, resumenArranque } from '../app/utils/cuenta.js';

test('cuenta de un pedido nuevo: precio + agregados − inicial − pagado = saldo', () => {
  const c = cuentaPedido({
    precioTotal: 3500, inicial: 200, saldoInicial: null,
    agregados: [{ monto: 500 }], pagos: [{ monto: 300 }, { monto: 200 }], cobro: { saldo: 3300 },
  });
  assert.deepEqual(c.filas.map((f) => [f.signo, f.texto, f.monto]), [
    ['', 'Precio total', 3500],
    ['+', 'Productos agregados', 500],
    ['−', 'Inicial (dejó al llevarse)', 200],
    ['−', 'Pagado', 500],
  ]);
  assert.equal(c.saldo, 3300);
  assert.equal(c.cuadra, true);
});

test('cuenta de una tarjeta migrada: arranca del saldo de la tarjeta y no muestra inicial', () => {
  const c = cuentaPedido({ precioTotal: 1465, inicial: 0, saldoInicial: 725, agregados: [], pagos: [{ monto: 100 }], cobro: { saldo: 625 } });
  assert.deepEqual(c.filas.map((f) => f.texto), ['Saldo al pasar la tarjeta', 'Pagado en Cuotero']);
  assert.equal(c.cuadra, true);
});

test('resumen al crear: lo que debe y cuántas cuotas', () => {
  assert.deepEqual(resumenArranque({ total: 3500, inicial: 0, cuota: 500, frecuencia: 'SEMANAL' }), { debe: 3500, cuotas: 7, porCuota: 'por semana' });
  assert.equal(resumenArranque({ total: 1000, inicial: 100, cuota: 200, frecuencia: 'MENSUAL' }).cuotas, 5);
  assert.match(resumenArranque({ total: 500, inicial: 500, cuota: 50 }).error, /a cuotas/);
  assert.equal(resumenArranque({ total: null }), null);
});
