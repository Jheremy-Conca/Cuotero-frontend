// Cliente HTTP de la API de Cuotero, pensado para mala señal:
// - GET guarda la última respuesta; sin conexión devuelve la copia guardada.
// - POST/PATCH reintentan; si sigue sin conexión, quedan en una cola local
//   que se envía sola al volver la señal (procesarCola).
// No depende de Nuxt: recibe fetch, storage y obtenerToken (fácil de probar).

export class ErrorApi extends Error {
  constructor(status, mensaje, detalles) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
  }
}

export class ErrorRed extends Error {
  constructor() {
    super('Sin conexión. Revisa tu señal e intenta de nuevo.');
  }
}

const CLAVE_CACHE = 'cuotero:cache:';
const CLAVE_COLA = 'cuotero:cola';
const CLAVE_FALLIDOS = 'cuotero:fallidos';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const nuevaClave = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export function crearClienteApi({ baseUrl, obtenerToken, fetch: f = globalThis.fetch, storage, timeoutMs = 15000, esperasReintento = [800, 2000], onNoAutorizado }) {
  const leer = (k, def) => {
    try {
      return JSON.parse(storage.getItem(k)) ?? def;
    } catch {
      return def;
    }
  };
  const escribir = (k, v) => {
    try {
      storage.setItem(k, JSON.stringify(v));
    } catch {
      /* almacenamiento lleno: no es crítico */
    }
  };

  async function pedir(metodo, ruta, body) {
    const token = await obtenerToken();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    let res;
    try {
      res = await f(`${baseUrl}/api${ruta}`, {
        method: metodo,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      });
    } catch {
      throw new ErrorRed();
    } finally {
      clearTimeout(t);
    }
    let datos = null;
    try {
      datos = await res.json();
    } catch {
      datos = null;
    }
    if (!res.ok) {
      if (res.status === 401) onNoAutorizado?.();
      throw new ErrorApi(res.status, datos?.error ?? 'Ocurrió un error. Intenta de nuevo.', datos?.detalles);
    }
    return datos;
  }

  async function conReintentos(fn) {
    for (let i = 0; ; i++) {
      try {
        return await fn();
      } catch (e) {
        if (!(e instanceof ErrorRed) || i >= esperasReintento.length) throw e;
        await esperar(esperasReintento[i]);
      }
    }
  }

  let procesando = null;

  async function enviarCola() {
    let enviados = 0;
    let fallidos = 0;
    for (;;) {
      const cola = leer(CLAVE_COLA, []);
      if (!cola.length) break;
      const item = cola[0];
      try {
        await pedir(item.metodo, item.ruta, item.body);
        enviados++;
      } catch (e) {
        if (e instanceof ErrorRed) break;
        if (e.status === 401) break; // sesión vencida: se reintenta después de entrar
        // El servidor lo rechazó (ej. ya no hay saldo): se aparta para que el usuario lo vea
        escribir(CLAVE_FALLIDOS, [...leer(CLAVE_FALLIDOS, []), { ...item, error: e.message }]);
        fallidos++;
      }
      escribir(CLAVE_COLA, leer(CLAVE_COLA, []).filter((x) => x.id !== item.id));
    }
    return { enviados, fallidos, quedan: leer(CLAVE_COLA, []).length };
  }

  const api = {
    // -> { datos, desdeCache, guardadoEn }
    async get(ruta) {
      try {
        const datos = await pedir('GET', ruta);
        escribir(CLAVE_CACHE + ruta, { datos, guardadoEn: new Date().toISOString() });
        return { datos, desdeCache: false, guardadoEn: null };
      } catch (e) {
        const enCache = e instanceof ErrorRed ? leer(CLAVE_CACHE + ruta, null) : null;
        if (enCache) return { datos: enCache.datos, desdeCache: true, guardadoEn: enCache.guardadoEn };
        throw e;
      }
    },

    // Copia guardada sin pedir nada (para pintar al instante mientras carga)
    enCache(ruta) {
      return leer(CLAVE_CACHE + ruta, null);
    },

    // -> { datos } o { encolado: true } si no hubo señal y encolar = true
    async enviar(metodo, ruta, body, { encolar = false, descripcion = '' } = {}) {
      // Pagos y seguimientos llevan un código único: si el servidor lo recibe dos veces
      // (respuesta perdida, reintento, envío desde la cola), lo guarda una sola vez.
      if (encolar && metodo === 'POST' && body && !body.clave) body = { ...body, clave: nuevaClave() };
      try {
        return { datos: await conReintentos(() => pedir(metodo, ruta, body)) };
      } catch (e) {
        if (!(e instanceof ErrorRed) || !encolar) throw e;
        const cola = leer(CLAVE_COLA, []);
        cola.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, metodo, ruta, body, descripcion, creadoEn: new Date().toISOString() });
        escribir(CLAVE_COLA, cola);
        return { encolado: true };
      }
    },

    pendientes() {
      return leer(CLAVE_COLA, []);
    },

    fallidos() {
      return leer(CLAVE_FALLIDOS, []);
    },

    descartarFallido(id) {
      escribir(CLAVE_FALLIDOS, leer(CLAVE_FALLIDOS, []).filter((x) => x.id !== id));
    },

    // Envía la cola en orden. Se detiene si no hay señal. Devuelve { enviados, fallidos, quedan }.
    // Si ya se está enviando, devuelve ese mismo envío (nunca dos a la vez: duplicaría pagos).
    procesarCola() {
      procesando ??= enviarCola().finally(() => {
        procesando = null;
      });
      return procesando;
    },

    // Borra las copias guardadas. La cola y los rechazados se conservan: son pagos que aún no llegan.
    limpiarCache() {
      for (let i = storage.length - 1; i >= 0; i--) {
        const k = storage.key(i);
        if (k?.startsWith(CLAVE_CACHE)) storage.removeItem(k);
      }
    },
  };
  return api;
}
