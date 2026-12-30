import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as f from '../app/utils/formato.js';

test('soles con formato S/ 1,450.00', () => {
  assert.equal(f.soles(1450), 'S/ 1,450.00');
  assert.equal(f.soles(0), 'S/ 0.00');
  assert.equal(f.soles(12.5), 'S/ 12.50');
  assert.equal(f.solesCorto(50), 'S/ 50');
  assert.equal(f.solesCorto(1450), 'S/ 1,450');
});

test('fechas sin horas', () => {
  assert.equal(f.fechaCorta('2026-12-21'), '21/12');
  assert.equal(f.fechaTarjeta('2026-03-02'), '02/03/26');
  assert.equal(f.fechaLarga('2026-12-18'), 'Viernes 18 de diciembre');
  assert.equal(f.fechaRelativa('2026-12-19', '2026-12-18'), 'mañana');
  assert.equal(f.fechaRelativa('2026-12-24', '2026-12-18'), 'el jue 24/12');
  assert.equal(f.proximoDiaSemana('2026-12-18', 1), '2026-12-21');
  assert.equal(f.proximoDiaSemana('2026-12-18', 5), '2026-12-25');
  assert.equal(f.hoyLima(new Date('2026-12-19T03:00:00Z')), '2026-12-18');
});

test('patrón como en la tarjeta (COB)', () => {
  assert.equal(f.textoPatron({ frecuencia: 'SEMANAL', diaSemana: 1 }), 'los lunes');
  assert.equal(f.textoPatron({ frecuencia: 'SEMANAL', diaSemana: 6 }), 'los sábados');
  assert.equal(f.textoPatron({ frecuencia: 'QUINCENAL', diasMes: [1, 16] }), 'el 1 y el 16 de cada mes');
  assert.equal(f.textoPatron({ frecuencia: 'MENSUAL', diasMes: [30] }), 'el 30 de cada mes');
  assert.equal(f.textoPago({ frecuencia: 'SEMANAL', diaSemana: 3, cuotaPactada: 50 }), 'Paga los miércoles · cuota S/ 50');
});

test('último seguimiento en una línea', () => {
  assert.equal(f.textoSeguimiento({ fecha: '2026-12-21', resultado: 'PROMETIO_PAGO', fechaPromesa: '2026-12-31' }), 'el 21/12 prometió pagar el 31/12');
  assert.equal(f.textoSeguimiento({ fecha: '2026-12-21', resultado: 'NO_RESPONDIO' }), 'el 21/12 no respondió');
});

test('leerMonto acepta lo que escribe el usuario', () => {
  assert.equal(f.leerMonto('50'), 50);
  assert.equal(f.leerMonto('1,450.50'), 1450.5);
  assert.equal(f.leerMonto('S/ 30'), 30);
  assert.equal(f.leerMonto('12.345'), null);
  assert.equal(f.leerMonto('abc'), null);
  assert.equal(f.leerMonto(''), null);
});
