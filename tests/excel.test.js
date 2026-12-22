import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strFromU8, unzipSync } from 'fflate';
import { crearXlsx, escaparXml, letraColumna, serieExcel } from '../app/utils/excel.js';
import { hojasRespaldo, nombreRespaldo } from '../app/utils/respaldo.js';

test('letras de columna, fecha de Excel y escape de XML', () => {
  assert.deepEqual([0, 25, 26, 27, 51, 52].map(letraColumna), ['A', 'Z', 'AA', 'AB', 'AZ', 'BA']);
  assert.equal(serieExcel('1900-03-01'), 61);
  assert.equal(serieExcel('2026-12-22'), 46378);
  assert.equal(escaparXml('A & B <c> "d"\u0007'), 'A &amp; B &lt;c&gt; &quot;d&quot;');
});

test('crearXlsx arma un zip con las hojas, montos, fechas y textos', () => {
  const xlsx = crearXlsx([
    { nombre: 'Pagos', columnas: [{ titulo: 'Fecha', tipo: 'fecha' }, { titulo: 'Cliente' }, { titulo: 'Monto', tipo: 'soles' }], filas: [['2026-12-22', 'Ana & Co', 50.5], ['2026-12-23', null, 10]] },
    { nombre: 'Pagos', columnas: [{ titulo: 'X' }], filas: [] },
  ]);
  const zip = unzipSync(xlsx);
  assert.ok(zip['[Content_Types].xml'] && zip['xl/styles.xml'] && zip['xl/worksheets/sheet2.xml']);
  const libro = strFromU8(zip['xl/workbook.xml']);
  assert.match(libro, /name="Pagos" sheetId="1"/);
  assert.match(libro, /name="Pagos \(2\)" sheetId="2"/); // nombres de hoja únicos
  const hoja = strFromU8(zip['xl/worksheets/sheet1.xml']);
  const estilos = strFromU8(zip['xl/styles.xml']);
  const xfs = [...estilos.match(/<cellXfs[^>]*>(.*)<\/cellXfs>/)[1].matchAll(/<xf [^>]*>/g)].map((m) => m[0]);
  const xf = (ref) => xfs[Number(hoja.match(new RegExp(`<c r="${ref}" s="(\\d+)"`))[1])];
  assert.match(hoja, /<c r="A2" s="\d+"><v>46378<\/v><\/c>/);
  assert.match(xf('A2'), /numFmtId="164"/); // fecha dd/mm/yyyy
  assert.match(hoja, /<c r="B2" s="\d+" t="inlineStr"><is><t xml:space="preserve">Ana &amp; Co<\/t><\/is><\/c>/);
  assert.match(hoja, /<c r="C2" s="\d+"><v>50.5<\/v><\/c>/);
  assert.match(xf('C2'), /numFmtId="4"/); // soles con 2 decimales
  assert.match(xf('A3'), /fillId="3"/); // fila alterna con color
  assert.match(hoja, /<c r="B3" s="\d+"\/>/); // celda vacía: sin valor, pero con borde y color
  assert.match(hoja, /<autoFilter ref="A1:C3"\/>/);
  assert.match(hoja, /state="frozen"/);
  assert.match(estilos, /FF1F5E3B/); // encabezado verde
  assert.match(libro, /<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Pagos'!\$A\$1:\$C\$3<\/definedName>/);
});

test('hojasRespaldo arma las 7 hojas con textos en español', () => {
  const r = {
    fecha: '2026-12-22',
    resumen: { clientes: 1, pedidos: 1, pedidosActivos: 1, totalVendido: 690, totalPagado: 50, deudaTotal: 640, totalCobrado: 50, atrasados: 0 },
    clientes: [{ id: 1, nombre: 'Ana Inventada', telefono: null, direccion: null, zona: 'Zona A', notas: null, pedidos: 1, pedidosActivos: 1, articulos: 'Mesa demo + Cubrecama', totalComprado: 690, pagado: 50, deuda: 640, cuota: 50, ultimoPago: '2026-12-11', montoUltimoPago: 50, proximoCobro: '2026-12-18', diasAtraso: 4 }],
    pedidos: [{ id: 3, cliente: 'Ana Inventada', articulo: 'Mesa demo', articuloCompleto: 'Mesa demo + Cubrecama', fechaVenta: '2026-12-04', precioTotal: 600, precioContado: null, inicial: 0, saldoInicial: null, agregado: 90, pagado: 50, saldo: 640, cuotaPactada: 50, frecuencia: 'SEMANAL', diaSemana: 5, diasMes: [], primerCobro: '2026-12-11', proximoCobro: '2026-12-18', diasAtraso: 4, estado: 'ACTIVA', notas: null }],
    pagos: [{ id: 1, pedidoId: 3, cliente: 'Ana Inventada', articulo: 'Mesa demo', fecha: '2026-12-11', monto: 50, nota: null }],
    agregados: [],
    seguimientos: [{ id: 1, pedidoId: 3, cliente: 'Ana Inventada', articulo: 'Mesa demo', fecha: '2026-12-18', resultado: 'PROMETIO_PAGO', fechaPromesa: '2026-12-24', nota: null }],
    productos: [{ id: 1, nombre: 'Cubrecama', categoria: null, activo: false }],
  };
  const hojas = hojasRespaldo(r);
  assert.deepEqual(hojas.map((h) => h.nombre), ['Resumen', 'Clientes', 'Pedidos', 'Pagos', 'Agregados', 'Seguimientos', 'Productos']);
  assert.equal(hojas.findIndex((h) => h.activa), 1); // abre en Clientes
  const libro = strFromU8(unzipSync(crearXlsx(hojas))['xl/workbook.xml']);
  assert.match(libro, /<workbookView activeTab="1"\/>/);
  for (const h of hojas) for (const f of h.filas) assert.equal(f.length, h.columnas.length, h.nombre);
  const c = hojas[1].filas[0];
  assert.deepEqual(c.slice(5, 14), ['Mesa demo + Cubrecama', 690, 50, 640, 50, '2026-12-11', 50, '2026-12-18', 4]);
  assert.ok(hojas[0].filas.some(([dato, valor]) => dato === 'Ya pagado (S/)' && valor.v === 50 && valor.tipo === 'soles'));
  const p = hojas[2].filas[0];
  assert.equal(p[3], 'Mesa demo + Cubrecama');
  assert.equal(p[13], 'Viernes (semanal)');
  assert.equal(p[17], 'Activo');
  assert.equal(hojas[5].filas[0][3], 'Prometió pagar');
  assert.equal(hojas[6].filas[0][2], 'Archivado');
  assert.equal(nombreRespaldo('2026-12-22'), 'cuotero-respaldo-2026-12-22.xlsx');
});
