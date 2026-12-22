// Convierte el respaldo de la API (GET /respaldo) en las hojas del Excel.
// Los saldos ya vienen calculados por la API; aquí solo se ordenan columnas y textos.
import { ESTADOS, RESULTADOS, textoPatron } from './formato.js';

const col = (titulo, tipo = 'texto', ancho = 14) => ({ titulo, tipo, ancho });

export function hojasRespaldo(r) {
  const s = r.resumen;
  return [
    {
      nombre: 'Resumen',
      columnas: [col('Dato', 'texto', 28), col('Valor', 'numero', 16)],
      filas: [
        ['Respaldo del', r.fecha],
        ['Clientes', s.clientes],
        ['Pedidos (todos)', s.pedidos],
        ['Pedidos activos', s.pedidosActivos],
        ['Pedidos atrasados', s.atrasados],
        ['Total vendido (S/)', s.totalVendido],
        ['Ya pagado (S/)', s.totalPagado],
        ['Deuda total (S/)', s.deudaTotal],
        ['Cobrado con Cuotero (S/)', s.totalCobrado],
      ],
    },
    {
      // Control por cliente: cuánto compró, cuánto pagó y cuánto debe (sin contar pedidos recogidos).
      nombre: 'Clientes',
      columnas: [
        col('N°', 'entero', 6),
        col('Nombre', 'texto', 28),
        col('Teléfono', 'texto', 13),
        col('Zona', 'texto', 16),
        col('Pedidos activos', 'entero', 9),
        col('Qué debe', 'texto', 36),
        col('Compró (S/)', 'soles', 12),
        col('Ya pagó (S/)', 'soles', 12),
        col('Debe (S/)', 'soles', 12),
        col('Cuota (S/)', 'soles', 10),
        col('Último pago', 'fecha', 12),
        col('Monto último pago (S/)', 'soles', 12),
        col('Próximo cobro', 'fecha', 12),
        col('Días de atraso', 'entero', 9),
        col('Dirección', 'texto', 30),
        col('Notas', 'texto', 30),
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
      columnas: [
        col('N°', 'entero', 6),
        col('Cliente', 'texto', 24),
        col('Artículo', 'texto', 32),
        col('Con lo agregado', 'texto', 40),
        col('Fecha venta', 'fecha', 12),
        col('Precio (S/)', 'soles', 12),
        col('Precio contado (S/)', 'soles', 12),
        col('Inicial (S/)', 'soles', 11),
        col('Saldo al migrar (S/)', 'soles', 12),
        col('Agregado (S/)', 'soles', 11),
        col('Pagado (S/)', 'soles', 11),
        col('Saldo (S/)', 'soles', 11),
        col('Cuota (S/)', 'soles', 10),
        col('Cobro', 'texto', 18),
        col('Primer cobro', 'fecha', 12),
        col('Próximo cobro', 'fecha', 12),
        col('Días de atraso', 'entero', 9),
        col('Estado', 'texto', 10),
        col('Notas', 'texto', 30),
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
        textoPatron(p),
        p.primerCobro,
        p.proximoCobro,
        p.diasAtraso || null,
        ESTADOS[p.estado] ?? p.estado,
        p.notas,
      ]),
    },
    {
      nombre: 'Pagos',
      columnas: [col('Fecha', 'fecha', 12), col('Cliente', 'texto', 24), col('Pedido N°', 'entero', 9), col('Artículo', 'texto', 32), col('Monto (S/)', 'soles', 11), col('Nota', 'texto', 30)],
      filas: r.pagos.map((x) => [x.fecha, x.cliente, x.pedidoId, x.articulo, x.monto, x.nota]),
    },
    {
      nombre: 'Agregados',
      columnas: [col('Fecha', 'fecha', 12), col('Cliente', 'texto', 24), col('Pedido N°', 'entero', 9), col('Producto', 'texto', 30), col('Cantidad', 'entero', 9), col('Precio c/u (S/)', 'soles', 12), col('Total (S/)', 'soles', 11), col('Nota', 'texto', 30)],
      filas: r.agregados.map((x) => [x.fecha, x.cliente, x.pedidoId, x.producto, x.cantidad, x.precioUnitario, x.total, x.nota]),
    },
    {
      nombre: 'Seguimientos',
      columnas: [col('Fecha', 'fecha', 12), col('Cliente', 'texto', 24), col('Pedido N°', 'entero', 9), col('Resultado', 'texto', 18), col('Prometió pagar el', 'fecha', 14), col('Nota', 'texto', 30)],
      filas: r.seguimientos.map((x) => [x.fecha, x.cliente, x.pedidoId, RESULTADOS[x.resultado] ?? x.resultado, x.fechaPromesa, x.nota]),
    },
    {
      nombre: 'Productos',
      columnas: [col('Nombre', 'texto', 34), col('Categoría', 'texto', 18), col('Estado', 'texto', 11)],
      filas: r.productos.map((p) => [p.nombre, p.categoria, p.activo ? 'Activo' : 'Archivado']),
    },
  ];
}

// "cuotero-respaldo-2026-12-22.xlsx"
export const nombreRespaldo = (fecha) => `cuotero-respaldo-${fecha}.xlsx`;
