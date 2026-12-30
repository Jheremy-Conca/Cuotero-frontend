// Líneas de un pedido en el formulario (producto del catálogo o texto libre). Puro, probado.
import { leerMonto } from './formato.js';

let siguiente = 0;
export function lineaVacia() {
  return { clave: ++siguiente, producto: null, descripcion: '', cantidad: 1, precio: '' };
}

// Detalles que devuelve la API -> líneas editables
export function lineasDesdeDetalles(detalles) {
  return detalles.map((d) => ({
    clave: ++siguiente,
    producto: d.productoId ? { id: d.productoId, nombre: d.descripcion } : null,
    descripcion: d.productoId ? '' : d.descripcion,
    cantidad: d.cantidad,
    precio: String(d.precioUnitario),
  }));
}

// Suma de cantidad × precio de las líneas con precio válido
export function totalLineas(lineas) {
  const t = lineas.reduce((acc, l) => acc + (leerMonto(l.precio) ?? 0) * (l.cantidad || 0), 0);
  return Math.round(t * 100) / 100;
}

// Un mensaje por línea (null si está bien)
export function erroresLineas(lineas) {
  return lineas.map((l) => {
    if (!l.producto && !l.descripcion.trim()) return 'Elige el producto de la lista (o toca "Solo para este pedido")';
    if (!Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > 999) return 'Cantidad de 1 a 999';
    if (!leerMonto(l.precio)) return 'Escribe el precio';
    return null;
  });
}

// Líneas -> `detalles` para la API
export function detallesParaApi(lineas) {
  return lineas.map((l) => ({
    productoId: l.producto?.id ?? null,
    descripcion: l.producto ? null : l.descripcion.trim(),
    cantidad: l.cantidad,
    precioUnitario: leerMonto(l.precio),
  }));
}
