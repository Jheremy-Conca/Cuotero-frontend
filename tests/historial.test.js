import { test } from 'node:test';
import assert from 'node:assert/strict';
import { historialPedido, totalAgregados } from '../app/utils/historial.js';

test('historialPedido mezcla pagos y agregados, el más reciente primero', () => {
  const pagos = [
    { id: 1, fecha: '2026-12-11', monto: 50, saldoDespues: 550 },
    { id: 2, fecha: '2026-12-18', monto: 50, saldoDespues: 590 },
  ];
  const agregados = [{ id: 7, fecha: '2026-12-18', monto: 90, saldoDespues: 640 }];
  const h = historialPedido(pagos, agregados);
  // el 18: primero se agregó (640) y luego pagó (590); al revés, el pago queda arriba
  assert.deepEqual(h.map((m) => [m.tipo, m.id]), [['pago', 2], ['agregado', 7], ['pago', 1]]);
  assert.deepEqual(historialPedido(pagos).map((m) => m.id), [2, 1]);
});

test('totalAgregados suma los montos', () => {
  assert.equal(totalAgregados([{ monto: 90 }, { monto: 0.1 }, { monto: 0.2 }]), 90.3);
  assert.equal(totalAgregados(), 0);
});
