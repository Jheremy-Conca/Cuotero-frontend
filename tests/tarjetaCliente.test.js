import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datosTarjeta, nombreArchivo } from '../app/utils/tarjetaCliente.js';

const base = {
  articulo: 'Ropero 3 puertas',
  cliente: { nombre: 'Rosa Mendoza Prueba' },
  precioTotal: 600,
  inicial: 50,
  saldoInicial: null,
  cuotaPactada: 50,
  frecuencia: 'SEMANAL',
  diaSemana: 3,
  diasMes: [],
  fechaVenta: '2026-10-31',
  estado: 'ACTIVA',
  notas: 'NO MOSTRAR: vive con la suegra',
  precioContado: 450,
  pagos: [
    { id: 1, fecha: '2026-11-10', monto: 50, saldoDespues: 500 },
    { id: 2, fecha: '2026-12-30', monto: 50, saldoDespues: 450 },
  ],
  agregados: [],
  seguimientos: [{ id: 1, fecha: '2026-12-23', resultado: 'NO_RESPONDIO', nota: 'NO MOSTRAR' }],
  cobro: { saldo: 450, proximoCobro: '2027-01-06', categoria: 'proximo', origen: 'calendario' },
};

test('tarjeta del cliente: debe, cuenta y pagos de la más antigua a la más nueva', () => {
  const d = datosTarjeta(base, '2026-12-30');
  assert.equal(d.debe, 450);
  assert.equal(d.pagado, false);
  assert.equal(d.cliente, 'Rosa Mendoza Prueba');
  assert.deepEqual(d.filas.map((f) => [f.fecha, f.pago, f.falta]), [
    ['2026-10-31', 50, 550],
    ['2026-11-10', 50, 500],
    ['2026-12-30', 50, 450],
  ]);
  assert.deepEqual(d.cuenta.map((f) => f.texto), ['Precio total', 'Inicial', 'Pagado']);
  assert.equal(d.proximo, 'miércoles 6 de enero');
  assert.equal(datosTarjeta({ ...base, cobro: { ...base.cobro, proximoCobro: '2026-12-30' } }, '2026-12-30').proximo, 'hoy');
  assert.equal(d.comoPaga, 'Paga los miércoles · cuota S/ 50');
});

test('tarjeta del cliente: no lleva notas, visitas ni precio al contado', () => {
  const texto = JSON.stringify(datosTarjeta(base, '2026-12-30'));
  assert.ok(!texto.includes('NO MOSTRAR'));
  assert.ok(!texto.includes('450.5') && !/contado/i.test(texto));
});

test('tarjeta del cliente: si está atrasado no muestra fecha vencida', () => {
  const d = datosTarjeta({ ...base, cobro: { ...base.cobro, proximoCobro: '2026-12-23', categoria: 'atrasado' } }, '2026-12-30');
  assert.equal(d.proximo, null);
});

test('tarjeta del cliente: migrada, agregados y muchas filas', () => {
  const pagos = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, fecha: `2026-0${1 + Math.floor(i / 3)}-1${i % 3}`, monto: 10, saldoDespues: 300 - 10 * (i + 1) }));
  const d = datosTarjeta(
    { ...base, saldoInicial: 300, pagos, agregados: [{ id: 1, fecha: '2026-01-05', monto: 40, cantidad: 2, descripcion: 'Silla', saldoDespues: 340 }], cobro: { saldo: 140 } },
    '2026-12-30',
    { maxFilas: 12 },
  );
  assert.equal(d.filas.length, 12);
  assert.equal(d.anteriores, 22 - 12);
  assert.equal(d.pagosAnteriores, 22 - 12 - 2); // la compra y el agregado no son pagos
  assert.equal(d.cuenta[0].texto, 'Saldo anterior');
  assert.ok(d.cuenta.some((f) => f.texto === 'Pagado'));
  const todo = datosTarjeta({ ...base, saldoInicial: 300, pagos: [], agregados: [{ id: 1, fecha: '2026-11-05', monto: 40, cantidad: 2, descripcion: 'Silla', saldoDespues: 340 }], cobro: { saldo: 340 } }, '2026-12-30');
  assert.equal(todo.filas[0].texto, 'Saldo anterior');
  assert.equal(todo.filas[1].texto, 'Se agregó: 2 × Silla');
});

test('tarjeta del cliente: pagado', () => {
  const d = datosTarjeta({ ...base, estado: 'PAGADA', cobro: { saldo: 0 } }, '2026-12-30');
  assert.equal(d.pagado, true);
  assert.equal(d.comoPaga, '');
  assert.equal(d.proximo, null);
});

test('nombre del archivo sin tildes ni espacios', () => {
  assert.equal(nombreArchivo('José Ñique Pérez', '2026-12-30'), 'saldo-jose-nique-perez-2026-12-30.png');
  assert.equal(nombreArchivo('', '2026-12-30'), 'saldo-cliente-2026-12-30.png');
});

test('tarjeta del cliente: fecha de hoy con año', () => {
  assert.equal(datosTarjeta(base, '2026-12-30').hoy, '30 de diciembre de 2026');
});
