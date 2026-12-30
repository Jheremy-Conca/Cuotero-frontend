// Datos de la "tarjeta" que se le manda al cliente cuando pide una foto de su saldo.
// Como la tarjeta de papel: fecha · pagó · le falta, de la más antigua a la más nueva.
// Solo lo que el cliente debe ver: sin notas internas, visitas, promesas, precio al contado ni días de atraso.
import { cuentaPedido } from './cuenta.js';
import { historialPedido } from './historial.js';
import { fechaLarga, textoPago, diferenciaDias } from './formato.js';

export const NEGOCIO = { nombre: 'Comercial Flores', lugar: 'Mercado 12 de Agosto · Carabayllo' };

// Textos de la cuenta pensados para el cliente (los de la app son para el dueño)
const TEXTO_CLIENTE = {
  'Saldo al pasar la tarjeta': 'Saldo anterior',
  'Inicial (dejó al llevarse)': 'Inicial',
  'Pagado en Cuotero': 'Pagado',
};

const r2 = (n) => Math.round(n * 100) / 100;

export function datosTarjeta(v, hoy, { maxFilas = 12 } = {}) {
  const cuenta = cuentaPedido(v);
  const migrada = v.saldoInicial != null;
  const arranque = r2(migrada ? v.saldoInicial : v.precioTotal - (v.inicial ?? 0));

  const filas = [
    {
      fecha: v.fechaVenta,
      tipo: 'inicio',
      texto: migrada ? 'Saldo anterior' : 'Compra',
      pago: !migrada && v.inicial ? v.inicial : null,
      falta: arranque,
    },
    ...historialPedido(v.pagos, v.agregados)
      .reverse()
      .map((m) =>
        m.tipo === 'pago'
          ? { fecha: m.fecha, tipo: 'pago', pago: m.monto, falta: m.saldoDespues }
          : { fecha: m.fecha, tipo: 'agregado', texto: `Se agregó: ${m.cantidad > 1 ? `${m.cantidad} × ` : ''}${m.descripcion}`, sube: m.monto, falta: m.saldoDespues },
      ),
  ];
  const anteriores = Math.max(0, filas.length - maxFilas);

  const c = v.cobro ?? {};
  const falta = v.estado === 'ACTIVA' && c.proximoCobro ? diferenciaDias(c.proximoCobro, hoy) : -1;
  const proximo = falta < 0 ? null : falta === 0 ? 'hoy' : falta === 1 ? 'mañana' : fechaLarga(c.proximoCobro).toLowerCase();

  return {
    negocio: NEGOCIO,
    hoy: `${fechaLarga(hoy).replace(/^\S+ /, '')} de ${hoy.slice(0, 4)}`, // "30 de diciembre de 2026"
    cliente: v.cliente?.nombre ?? '',
    articulo: v.articulo,
    detalles: v.detalles?.length > 1 || v.detalles?.[0]?.cantidad > 1 ? v.detalles.map((d) => `${d.cantidad > 1 ? `${d.cantidad} × ` : ''}${d.descripcion}`) : [],
    comoPaga: v.estado === 'ACTIVA' ? textoPago(v) : '',
    proximo,
    pagado: v.estado === 'PAGADA' || cuenta.saldo <= 0,
    debe: cuenta.saldo,
    cuenta: cuenta.filas.map((f) => ({ ...f, texto: TEXTO_CLIENTE[f.texto] ?? f.texto })),
    filas: filas.slice(anteriores),
    anteriores,
    pagosAnteriores: filas.slice(0, anteriores).filter((f) => f.tipo === 'pago').length,
    totalPagos: (v.pagos ?? []).length,
  };
}

// "saldo-rosa-mendoza-2026-12-30.png"
export function nombreArchivo(cliente, hoy) {
  const limpio = String(cliente)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `saldo-${limpio || 'cliente'}-${hoy}.png`;
}

