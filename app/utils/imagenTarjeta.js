// Dibuja la tarjeta del cliente (datos de datosTarjeta) en una imagen PNG, sin librerías.
// Ancho fijo de 1080 px (se ve nítida en cualquier celular); el alto depende de cuántos pagos haya.
import { soles, solesCorto, fechaTarjeta } from './formato.js';

const ANCHO = 1080;
const M = 64; // margen
const C = {
  fondo: '#f4f7f4',
  tarjeta: '#ffffff',
  verde: '#0f5a2e',
  verdeSuave: '#e6f0e8',
  texto: '#15201a',
  gris: '#56625b',
  linea: '#dce3de',
  naranja: '#a35a00',
};
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

function fuente(ctx, px, peso = 400) {
  ctx.font = `${peso} ${px}px ${FUENTE}`;
}

// Parte un texto en líneas que entren en `ancho`
function lineas(ctx, texto, ancho) {
  const palabras = String(texto).split(/\s+/);
  const out = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (ctx.measureText(prueba).width <= ancho || !actual) actual = prueba;
    else {
      out.push(actual);
      actual = p;
    }
  }
  if (actual) out.push(actual);
  return out;
}

function caja(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Recorre el dibujo; con dibujar=false solo mide el alto
function pintar(ctx, d, dibujar) {
  const W = ANCHO - 2 * M;
  let y = 0;
  const texto = (t, x, yy, { px = 34, peso = 400, color = C.texto, alinear = 'left' } = {}) => {
    if (!dibujar) return;
    fuente(ctx, px, peso);
    ctx.fillStyle = color;
    ctx.textAlign = alinear;
    ctx.fillText(t, x, yy);
  };
  const parrafo = (t, x, ancho, opts) => {
    fuente(ctx, opts.px, opts.peso ?? 400);
    for (const l of lineas(ctx, t, ancho)) {
      y += opts.px * 1.3;
      texto(l, x, y, opts);
    }
  };

  // Encabezado del negocio (banda verde)
  if (dibujar) caja(ctx, 0, 0, ANCHO, 200, 0, C.verde);
  texto(d.negocio.nombre, ANCHO / 2, 92, { px: 56, peso: 800, color: '#ffffff', alinear: 'center' });
  texto(d.negocio.lugar, ANCHO / 2, 148, { px: 30, color: '#d6e8da', alinear: 'center' });
  y = 200 + 56;

  // Cliente y producto
  texto('Cliente', M, (y += 30), { px: 28, color: C.gris });
  parrafo(d.cliente, M, W, { px: 44, peso: 700 });
  y += 24;
  texto('Producto', M, (y += 30), { px: 28, color: C.gris });
  parrafo(d.articulo, M, W, { px: 38, peso: 600 });
  for (const det of d.detalles) parrafo(`• ${det}`, M + 8, W - 8, { px: 30, color: C.gris });
  if (d.comoPaga) {
    y += 8;
    parrafo(d.comoPaga, M, W, { px: 32, color: C.gris });
  }
  y += 40;

  // Lo que debe, bien grande
  const altoDebe = d.proximo ? 250 : 210;
  if (dibujar) caja(ctx, M, y, W, altoDebe, 28, d.pagado ? C.verde : C.verdeSuave);
  const colorDebe = d.pagado ? '#ffffff' : C.verde;
  texto(d.pagado ? '¡Pedido pagado por completo!' : 'Debe hoy', ANCHO / 2, y + 66, { px: 36, peso: 600, color: colorDebe, alinear: 'center' });
  texto(soles(d.debe), ANCHO / 2, y + 150, { px: 84, peso: 800, color: d.pagado ? '#ffffff' : C.texto, alinear: 'center' });
  texto(d.pagado ? 'Gracias por cumplir con sus pagos' : `al ${d.hoy}`, ANCHO / 2, y + 196, {
    px: 28,
    color: d.pagado ? '#d6e8da' : C.gris,
    alinear: 'center',
  });
  if (d.proximo) texto(`Próximo pago: ${d.proximo}`, ANCHO / 2, y + 236, { px: 30, peso: 600, color: C.verde, alinear: 'center' });
  y += altoDebe + 56;

  // Cuenta: cómo se llega a lo que debe
  texto('Cuenta', M, (y += 40), { px: 36, peso: 700 });
  y += 20;
  const filaCuenta = 64;
  const altoCuenta = (d.cuenta.length + 1) * filaCuenta;
  if (dibujar) {
    caja(ctx, M, y, W, altoCuenta, 24, C.tarjeta);
    ctx.strokeStyle = C.linea;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(M, y, W, altoCuenta, 24);
    ctx.stroke();
  }
  for (const [i, f] of d.cuenta.entries()) {
    const yy = y + i * filaCuenta + 42;
    texto(f.texto, M + 32, yy, { px: 32 });
    texto(`${f.signo === '−' ? '− ' : f.signo === '+' ? '+ ' : ''}${soles(f.monto)}`, ANCHO - M - 32, yy, { px: 32, alinear: 'right', color: f.signo === '+' ? C.naranja : C.texto });
    if (dibujar) {
      ctx.fillStyle = C.linea;
      ctx.fillRect(M + 24, y + (i + 1) * filaCuenta, W - 48, 2);
    }
  }
  const yDebe = y + d.cuenta.length * filaCuenta + 44;
  texto('Debe', M + 32, yDebe, { px: 34, peso: 800 });
  texto(soles(d.debe), ANCHO - M - 32, yDebe, { px: 34, peso: 800, alinear: 'right' });
  y += altoCuenta + 56;

  // Pagos, como en la tarjeta de papel
  texto('Pagos', M, (y += 40), { px: 36, peso: 700 });
  y += 20;
  const col = { fecha: M + 32, pago: M + W * 0.62, falta: ANCHO - M - 32 };
  const filaPago = 62;
  const conNota = d.filas.filter((f) => f.tipo === 'agregado').length;
  const altoPagos = 64 + (d.anteriores ? 52 : 0) + d.filas.length * filaPago + conNota * 36;
  if (dibujar) {
    caja(ctx, M, y, W, altoPagos, 24, C.tarjeta);
    ctx.strokeStyle = C.linea;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(M, y, W, altoPagos, 24);
    ctx.stroke();
  }
  let yy = y + 44;
  texto('FECHA', col.fecha, yy, { px: 24, peso: 700, color: C.gris });
  texto('PAGÓ', col.pago, yy, { px: 24, peso: 700, color: C.gris, alinear: 'right' });
  texto('LE FALTA', col.falta, yy, { px: 24, peso: 700, color: C.gris, alinear: 'right' });
  yy += 20;
  if (d.anteriores) {
    yy += 40;
    const n = d.pagosAnteriores;
    texto(n ? `… y ${n} ${n === 1 ? 'pago anterior' : 'pagos anteriores'} (están sumados en la cuenta)` : '… desde la compra', col.fecha, yy, { px: 26, color: C.gris });
    yy += 12;
  }
  for (const f of d.filas) {
    if (dibujar) {
      ctx.fillStyle = C.linea;
      ctx.fillRect(M + 24, yy, W - 48, 2);
    }
    yy += 44;
    const gris = f.tipo === 'inicio';
    texto(fechaTarjeta(f.fecha), col.fecha, yy, { px: 32, color: gris ? C.gris : C.texto });
    const medio =
      f.tipo === 'pago' ? solesCorto(f.pago) : f.tipo === 'agregado' ? `+ ${solesCorto(f.sube)}` : f.pago ? `inicial ${solesCorto(f.pago)}` : f.texto.toLowerCase();
    texto(medio, col.pago, yy, { px: 32, alinear: 'right', color: f.tipo === 'agregado' ? C.naranja : gris ? C.gris : C.texto });
    texto(solesCorto(f.falta), col.falta, yy, { px: 32, peso: 700, alinear: 'right', color: gris ? C.gris : C.texto });
    if (f.tipo === 'agregado') {
      yy += 36;
      texto(f.texto, col.fecha, yy, { px: 24, color: C.naranja });
    }
    yy += filaPago - 44;
  }
  y += altoPagos + 48;

  texto(`Actualizado el ${d.hoy}`, ANCHO / 2, (y += 30), { px: 26, color: C.gris, alinear: 'center' });
  texto('Gracias por su preferencia', ANCHO / 2, (y += 44), { px: 28, peso: 600, color: C.verde, alinear: 'center' });
  // Espacio extra abajo: WhatsApp pone la hora encima de la esquina de la imagen
  return y + 150;
}

// Devuelve un Blob PNG con la tarjeta
export async function imagenTarjeta(d) {
  await document.fonts?.ready;
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  const ctx = lienzo.getContext('2d');
  lienzo.height = Math.ceil(pintar(ctx, d, false));
  ctx.fillStyle = C.fondo;
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.textBaseline = 'alphabetic';
  pintar(ctx, d, true);
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo crear la imagen'))), 'image/png'));
}
