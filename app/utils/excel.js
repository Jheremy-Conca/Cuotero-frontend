// Genera un archivo Excel (.xlsx) mínimo en el navegador, sin servidor.
// Un .xlsx es un zip con XML: hojas con encabezado en negrita y fijo, columnas con ancho,
// montos con 2 decimales y fechas como fecha de verdad (se pueden ordenar y filtrar en Excel).
import { strToU8, zipSync } from 'fflate';

// Estilos (índices de cellXfs en styles.xml)
const ESTILO = { normal: 0, encabezado: 1, soles: 2, fecha: 3, entero: 4 };

// Quita caracteres que el XML no permite y escapa los especiales
export function escaparXml(txt) {
  return String(txt)
    .replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 0 -> "A", 26 -> "AA"
export function letraColumna(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

// "2026-12-21" -> número de serie de Excel (días desde 1899-12-30)
export function serieExcel(fecha) {
  const [y, m, d] = fecha.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000);
}

// Nombre de hoja válido: sin : \ / ? * [ ] y hasta 31 caracteres, sin repetir
function nombresHojas(hojas) {
  const usados = new Set();
  return hojas.map((h, i) => {
    let n = String(h.nombre ?? '').replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 31) || `Hoja ${i + 1}`;
    for (let k = 2; usados.has(n.toLowerCase()); k++) n = `${n.slice(0, 27)} (${k})`;
    usados.add(n.toLowerCase());
    return n;
  });
}

function celda(ref, valor, tipo) {
  if (valor == null || valor === '') return '';
  if (tipo === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return `<c r="${ref}" s="${ESTILO.fecha}"><v>${serieExcel(valor)}</v></c>`;
  if ((tipo === 'soles' || tipo === 'numero' || tipo === 'entero') && Number.isFinite(Number(valor)) && typeof valor !== 'boolean') {
    const s = tipo === 'soles' ? ESTILO.soles : tipo === 'entero' ? ESTILO.entero : ESTILO.normal;
    return `<c r="${ref}" s="${s}"><v>${Number(valor)}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`;
}

function xmlHoja({ columnas, filas }) {
  const anchos = columnas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho ?? 14}" customWidth="1"/>`).join('');
  const encabezado = columnas
    .map((c, i) => `<c r="${letraColumna(i)}1" t="inlineStr" s="${ESTILO.encabezado}"><is><t xml:space="preserve">${escaparXml(c.titulo)}</t></is></c>`)
    .join('');
  const cuerpo = filas
    .map((fila, f) => {
      const n = f + 2;
      return `<row r="${n}">${columnas.map((c, i) => celda(`${letraColumna(i)}${n}`, fila[i], c.tipo)).join('')}</row>`;
    })
    .join('');
  const congelar = filas.length ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetViews><sheetView workbookViewId="0">${congelar}</sheetView></sheetViews>` +
    `<cols>${anchos}</cols>` +
    `<sheetData><row r="1">${encabezado}</row>${cuerpo}</sheetData>` +
    '</worksheet>'
  );
}

const ESTILOS =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="5">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

/**
 * @param {{ nombre: string, columnas: { titulo: string, tipo?: 'texto'|'numero'|'entero'|'soles'|'fecha', ancho?: number }[], filas: any[][] }[]} hojas
 * @returns {Uint8Array} contenido del .xlsx
 */
export function crearXlsx(hojas) {
  const nombres = nombresHojas(hojas);
  const ns = 'http://schemas.openxmlformats.org';
  const archivos = {
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<Types xmlns="${ns}/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '</Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<Relationships xmlns="${ns}/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      '</Relationships>',
    'xl/workbook.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>` +
      nombres.map((n, i) => `<sheet name="${escaparXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<Relationships xmlns="${ns}/package/2006/relationships">` +
      hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${hojas.length + 1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>',
    'xl/styles.xml': ESTILOS,
  };
  hojas.forEach((h, i) => (archivos[`xl/worksheets/sheet${i + 1}.xml`] = xmlHoja(h)));
  return zipSync(Object.fromEntries(Object.entries(archivos).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
