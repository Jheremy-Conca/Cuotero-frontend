import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearClienteApi, ErrorApi, ErrorRed } from '../app/utils/clienteApi.js';

function memoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i],
    get length() {
      return m.size;
    },
  };
}

function fetchFalso() {
  const estado = { online: true, llamadas: [], respuesta: () => ({ status: 200, body: { ok: true } }) };
  const f = async (url, init) => {
    estado.llamadas.push({ url, ...init });
    if (!estado.online) throw new TypeError('Failed to fetch');
    const { status, body } = estado.respuesta(url, init);
    return { ok: status < 400, status, json: async () => body };
  };
  return { f, estado };
}

const nuevo = (f, storage = memoria(), extra = {}) =>
  crearClienteApi({ baseUrl: 'https://api.test', obtenerToken: async () => 'tok', fetch: f, storage, esperasReintento: [1, 1], ...extra });

test('envía el token y arma la URL bajo /api', async () => {
  const { f, estado } = fetchFalso();
  await nuevo(f).get('/cobranza/hoy');
  assert.equal(estado.llamadas[0].url, 'https://api.test/api/cobranza/hoy');
  assert.equal(estado.llamadas[0].headers.Authorization, 'Bearer tok');
});

test('sin señal, GET devuelve la última copia guardada', async () => {
  const { f, estado } = fetchFalso();
  const api = nuevo(f);
  estado.respuesta = () => ({ status: 200, body: { lista: [1, 2] } });
  await api.get('/cobranza/hoy');
  estado.online = false;
  const r = await api.get('/cobranza/hoy');
  assert.equal(r.desdeCache, true);
  assert.deepEqual(r.datos, { lista: [1, 2] });
  await assert.rejects(api.get('/clientes'), ErrorRed);
});

test('errores de la API llegan con su mensaje en español', async () => {
  const { f, estado } = fetchFalso();
  let salio = false;
  const api = nuevo(f, memoria(), { onNoAutorizado: () => (salio = true) });
  estado.respuesta = () => ({ status: 400, body: { error: 'El monto supera el saldo (S/ 20.00)' } });
  await assert.rejects(api.enviar('POST', '/ventas/1/pagos', { monto: 50 }), (e) => e instanceof ErrorApi && e.status === 400 && /supera/.test(e.message));
  estado.respuesta = () => ({ status: 401, body: { error: 'Sesión inválida o vencida' } });
  await assert.rejects(api.get('/clientes'));
  assert.equal(salio, true);
});

test('registrar sin señal: reintenta, encola y envía al volver la señal', async () => {
  const { f, estado } = fetchFalso();
  const api = nuevo(f);
  estado.online = false;
  const r = await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true, descripcion: 'Pago S/ 50' });
  assert.deepEqual(r, { encolado: true });
  assert.equal(estado.llamadas.length, 3); // 1 intento + 2 reintentos
  assert.equal(api.pendientes().length, 1);

  assert.deepEqual(await api.procesarCola(), { enviados: 0, fallidos: 0, quedan: 1 });
  estado.online = true;
  assert.deepEqual(await api.procesarCola(), { enviados: 1, fallidos: 0, quedan: 0 });
  assert.equal(JSON.parse(estado.llamadas.at(-1).body).monto, 50);
});

test('si el servidor rechaza un pendiente, pasa a fallidos con el motivo', async () => {
  const { f, estado } = fetchFalso();
  const api = nuevo(f);
  estado.online = false;
  await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true });
  estado.online = true;
  estado.respuesta = () => ({ status: 409, body: { error: 'Solo se registran pagos en pedidos activos' } });
  assert.deepEqual(await api.procesarCola(), { enviados: 0, fallidos: 1, quedan: 0 });
  assert.match(api.fallidos()[0].error, /pedidos activos/);
  api.descartarFallido(api.fallidos()[0].id);
  assert.equal(api.fallidos().length, 0);
});

test('dos envíos de la cola a la vez no duplican el pago', async () => {
  const { f, estado } = fetchFalso();
  const api = nuevo(f);
  estado.online = false;
  await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true });
  estado.online = true;
  estado.llamadas.length = 0;
  const [a, b] = await Promise.all([api.procesarCola(), api.procesarCola()]);
  assert.equal(estado.llamadas.length, 1);
  assert.equal(a, b);
  assert.equal(a.enviados, 1);
});

test('cada pago lleva una clave única que se repite igual en reintentos y en la cola', async () => {
  const { f, estado } = fetchFalso();
  const api = nuevo(f);
  estado.online = false;
  await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true });
  estado.online = true;
  await api.procesarCola();
  const claves = estado.llamadas.map((l) => JSON.parse(l.body).clave);
  assert.equal(claves.length, 4); // 3 intentos sin señal + envío de la cola
  assert.ok(claves[0] && claves[0].length >= 8);
  assert.equal(new Set(claves).size, 1);
  await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true });
  assert.notEqual(JSON.parse(estado.llamadas.at(-1).body).clave, claves[0]);
});

test('lo que no se encola (editar, crear cliente) no lleva clave', async () => {
  const { f, estado } = fetchFalso();
  await nuevo(f).enviar('POST', '/clientes', { nombre: 'X' });
  assert.equal(JSON.parse(estado.llamadas[0].body).clave, undefined);
});

test('cerrar sesión borra las copias guardadas pero no los pagos por enviar', async () => {
  const { f, estado } = fetchFalso();
  const storage = memoria();
  const api = nuevo(f, storage);
  await api.get('/cobranza/hoy');
  estado.online = false;
  await api.enviar('POST', '/ventas/1/pagos', { monto: 50 }, { encolar: true });
  api.limpiarCache();
  assert.equal(api.enCache('/cobranza/hoy'), null);
  assert.equal(api.pendientes().length, 1);
});
