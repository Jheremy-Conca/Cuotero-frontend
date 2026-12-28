// Arma el Excel del respaldo (datos con el formato de GET /respaldo) y lo descarga en el celular.
export async function descargarExcelRespaldo(datos, nombre = nombreRespaldo(datos.fecha)) {
  const { crearXlsx } = await import('~/utils/excel.js');
  const blob = new Blob([crearXlsx(hojasRespaldo(datos))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
