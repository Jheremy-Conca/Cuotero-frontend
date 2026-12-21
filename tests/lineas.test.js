import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detallesParaApi, erroresLineas, lineaVacia, lineasDesdeDetalles, totalLineas } from '../app/utils/lineas.js';

const ropero = { id: 1, nombre: 'Ropero demo', precioCuotas: 650 };

test('totalLineas suma cantidad × precio e ignora precios vacíos', () => {
  const a = { ...lineaVacia(), producto: ropero, precio: '650' };
  const b = { ...lineaVacia(), descripcion: 'Silla', cantidad: 4, precio: '25.50' };
  const c = { ...lineaVacia(), descripcion: 'Sin precio' };
  assert.equal(totalLineas([a, b, c]), 752);
  assert.notEqual(a.clave, b.clave);
});

test('erroresLineas marca solo las líneas incompletas', () => {
  const r = erroresLineas([
    { ...lineaVacia(), producto: ropero, precio: '650' },
    { ...lineaVacia(), precio: '10' },
    { ...lineaVacia(), descripcion: 'Mesa', precio: '' },
    { ...lineaVacia(), descripcion: 'Mesa', precio: '5', cantidad: 0 },
  ]);
  assert.equal(r[0], null);
  assert.match(r[1], /producto/);
  assert.match(r[2], /precio/);
  assert.match(r[3], /Cantidad/);
});

test('detallesParaApi y lineasDesdeDetalles van y vuelven', () => {
  const lineas = [
    { ...lineaVacia(), producto: ropero, precio: '650' },
    { ...lineaVacia(), descripcion: ' Mueble a medida ', cantidad: 2, precio: '1,200' },
  ];
  const d = detallesParaApi(lineas);
  assert.deepEqual(d, [
    { productoId: 1, descripcion: null, cantidad: 1, precioUnitario: 650 },
    { productoId: null, descripcion: 'Mueble a medida', cantidad: 2, precioUnitario: 1200 },
  ]);
  const vuelta = lineasDesdeDetalles([
    { productoId: 1, descripcion: 'Ropero demo', cantidad: 1, precioUnitario: 650 },
    { productoId: null, descripcion: 'Mueble a medida', cantidad: 2, precioUnitario: 1200 },
  ]);
  assert.deepEqual(detallesParaApi(vuelta), d);
});
