// Convierte el respaldo de la API (GET /respaldo) en las hojas del Excel.
// Los saldos ya vienen calculados por la API; aquí solo se ordenan columnas y textos.
import { ESTADOS, RESULTADOS, textoPatron } from './formato.js';

const mayuscula = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

const col = (titulo, tipo = 'texto', ancho = 14, resalte) => ({ titulo, tipo, ancho, ...(resalte && { resalte }) });
// Colores de pestaña: verde (dinero/clientes), ámbar (pedidos), gris (catálogo)
const VERDE = 'FF1F5E3B';
const AMBAR = 'FFB7791F';
const GRIS = 'FF6B7280';
const soles = (v, resalte) => ({ v, tipo: 'soles', ...(resalte && { resalte }) });
const entero = (v, resalte) => ({ v, tipo: 'entero', ...(resalte && { resalte }) });

export function hojasRespaldo(r) {
  const s = r.resumen;
  return [
    {
      nombre: 'Resumen',
      color: VERDE,
      columnas: [col('Dato', 'texto', 32, 'negrita'), col('Valor', 'numero', 18)],
      filas: [
        ['Respaldo del', { v: r.fecha, tipo: 'fecha' }],
        ['Clientes', entero(s.clientes)],
        ['Pedidos (todos)', entero(s.pedidos)],
        ['Pedidos activos', entero(s.pedidosActivos)],
        ['Pedidos atrasados', entero(s.atrasados, 'alerta')],
        ['Total vendido (S/)', soles(s.totalVendido)],
        ['Ya pagado (S/)', soles(s.totalPagado, 'pagado')],
        ['Deuda total (S/)', soles(s.deudaTotal, 'debe')],
        ['Cobrado con Cuotero (S/)', soles(s.totalCobrado)],
      ],
    },
    {
      // Control por cliente: cuánto compró, cuánto pagó y cuánto debe (sin contar pedidos recogidos).
      nombre: 'Clientes',
      color: VERDE,
      activa: true, // el Excel se abre aquí
      fijarColumnas: 2,
      columnas: [
        col('N°', 'entero', 6),
        col('Nombre', 'texto', 32, 'negrita'),
        col('Teléfono', 'texto', 13),
        col('Zona', 'texto', 18),
        col('Pedidos activos', 'entero', 10),
        col('Qué debe', 'texto', 55),
        col('Compró (S/)', 'soles', 14),
        col('Ya pagó (S/)', 'soles', 14, 'pagado'),
        col('Debe (S/)', 'soles', 14, 'debe'),
        col('Cuota (S/)', 'soles', 12),
        col('Último pago', 'fecha', 13),
        col('Monto último pago (S/)', 'soles', 14),
        col('Próximo cobro', 'fecha', 13),
        col('Días de atraso', 'entero', 10, 'alerta'),
        col('Dirección', 'texto', 40),
        col('Notas', 'texto', 40),
      ],
      filas: r.clientes.map((c) => [
        c.id,
        c.nombre,
        c.telefono,
        c.zona,
        c.pedidosActivos,
        c.articulos ?? null,
        c.totalComprado ?? null,
        c.pagado ?? null,
        c.deuda,
        c.cuota || null,
        c.ultimoPago ?? null,
        c.montoUltimoPago ?? null,
        c.proximoCobro ?? null,
        c.diasAtraso || null,
        c.direccion,
        c.notas,
      ]),
    },
    {
      nombre: 'Pedidos',
      color: AMBAR,
      fijarColumnas: 2,
      columnas: [
        col('N°', 'entero', 6),
        col('Cliente', 'texto', 30, 'negrita'),
        col('Artículo', 'texto', 55),
        col('Con lo agregado', 'texto', 45),
        col('Fecha venta', 'fecha', 13),
        col('Precio (S/)', 'soles', 13),
        col('Precio contado (S/)', 'soles', 13),
        col('Inicial (S/)', 'soles', 12),
        col('Saldo al migrar (S/)', 'soles', 13),
        col('Agregado (S/)', 'soles', 12),
        col('Pagado en Cuotero (S/)', 'soles', 13, 'pagado'),
        col('Saldo (S/)', 'soles', 13, 'debe'),
        col('Cuota (S/)', 'soles', 12),
        col('Cobro', 'texto', 24),
        col('Primer cobro', 'fecha', 13),
        col('Próximo cobro', 'fecha', 13),
        col('Días de atraso', 'entero', 10, 'alerta'),
        col('Estado', 'texto', 12),
        col('Notas', 'texto', 40),
      ],
      filas: r.pedidos.map((p) => [
        p.id,
        p.cliente,
        p.articulo,
        p.articuloCompleto !== p.articulo ? p.articuloCompleto : null,
        p.fechaVenta,
        p.precioTotal,
        p.precioContado,
        p.inicial || null,
        p.saldoInicial,
        p.agregado || null,
        p.pagado,
        p.saldo,
        p.cuotaPactada,
        mayuscula(textoPatron(p)),
        p.primerCobro,
        p.proximoCobro,
        p.diasAtraso || null,
        ESTADOS[p.estado] ?? p.estado,
        p.notas,
      ]),
    },
    {
      nombre: 'Pagos',
      color: VERDE,
      columnas: [col('Fecha', 'fecha', 13), col('Cliente', 'texto', 30, 'negrita'), col('Pedido N°', 'entero', 10), col('Artículo', 'texto', 50), col('Monto (S/)', 'soles', 13, 'pagado'), col('Nota', 'texto', 40)],
      filas: r.pagos.map((x) => [x.fecha, x.cliente, x.pedidoId, x.articulo, x.monto, x.nota]),
    },
    {
      nombre: 'Agregados',
      color: AMBAR,
      columnas: [col('Fecha', 'fecha', 13), col('Cliente', 'texto', 30, 'negrita'), col('Pedido N°', 'entero', 10), col('Producto', 'texto', 40), col('Cantidad', 'entero', 10), col('Precio c/u (S/)', 'soles', 13), col('Total (S/)', 'soles', 13), col('Nota', 'texto', 40)],
      filas: r.agregados.map((x) => [x.fecha, x.cliente, x.pedidoId, x.producto, x.cantidad, x.precioUnitario, x.total, x.nota]),
    },
    {
      nombre: 'Seguimientos',
      color: AMBAR,
      columnas: [col('Fecha', 'fecha', 13), col('Cliente', 'texto', 30, 'negrita'), col('Pedido N°', 'entero', 10), col('Resultado', 'texto', 20), col('Prometió pagar el', 'fecha', 14), col('Nota', 'texto', 45)],
      filas: r.seguimientos.map((x) => [x.fecha, x.cliente, x.pedidoId, RESULTADOS[x.resultado] ?? x.resultado, x.fechaPromesa, x.nota]),
    },
    {
      nombre: 'Productos',
      color: GRIS,
      columnas: [col('Nombre', 'texto', 45, 'negrita'), col('Categoría', 'texto', 22), col('Estado', 'texto', 12)],
      filas: r.productos.map((p) => [p.nombre, p.categoria, p.activo ? 'Activo' : 'Archivado']),
    },
  ];
}

// "cuotero-respaldo-2026-12-22.xlsx"
export const nombreRespaldo = (fecha) => `cuotero-respaldo-${fecha}.xlsx`;
