// Genera un archivo Excel (.xlsx) mínimo en el navegador, sin servidor.
// Un .xlsx es un zip con XML: encabezado verde fijo con filtros, filas alternas, bordes suaves,
// columnas con ancho, montos con 2 decimales, fechas de verdad y resaltes (deuda, pagado, atraso).
import { strToU8, zipSync } from 'fflate';

// Paleta (verde de la app, tonos suaves para filas y resaltes). Colores ARGB.
const COLOR = {
  texto: 'FF1F2937',
  verde: 'FF1F5E3B', // encabezado, igual que el color principal de la app
  banda: 'FFEEF5F0', // filas alternas
  borde: 'FFD5DED8',
  rojo: 'FFB42318',
  fondoAlerta: 'FFFDECEA',
  fondoDebe: 'FFFFF4E0',
  verdeTexto: 'FF1F6B3A',
};
const FORMATO = { texto: 0, numero: 0, soles: 4, fecha: 164, entero: 1 };
// fuente: 0 normal, 1 encabezado (blanca), 2 roja negrita, 3 verde negrita, 4 negrita
// relleno: 0 ninguno, 1 gray125 (obligatorio), 2 verde, 3 banda, 4 alerta, 5 debe
const RESALTE = {
  debe: { fuente: 2, relleno: 5 },
  pagado: { fuente: 3 },
  alerta: { fuente: 2, relleno: 4, soloPositivo: true },
  negrita: { fuente: 4 },
};

// Registro de estilos (cellXfs) que se van usando; 0 = normal, 1 = encabezado
function registroEstilos() {
  const lista = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>',
  ];
  const indice = new Map();
  return {
    lista,
    usar(numFmt, fuente, relleno) {
      const k = `${numFmt}|${fuente}|${relleno}`;
      if (!indice.has(k)) {
        indice.set(k, lista.length);
        lista.push(
          `<xf numFmtId="${numFmt}" fontId="${fuente}" fillId="${relleno}" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>`,
        );
      }
      return indice.get(k);
    },
  };
}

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

// Una celda puede ser un valor simple o { v, tipo?, resalte? } para cambiar el formato de esa celda
function celda(ref, entrada, col, banda, estilos) {
  const obj = entrada !== null && typeof entrada === 'object';
  const valor = obj ? entrada.v : entrada;
  const tipo = (obj && entrada.tipo) || col.tipo || 'texto';
  const res = RESALTE[(obj && entrada.resalte) || col.resalte];
  const vacio = valor == null || valor === '';
  const esNumero = ['soles', 'numero', 'entero'].includes(tipo) && !vacio && typeof valor !== 'boolean' && Number.isFinite(Number(valor));
  const aplica = res && (!res.soloPositivo || (esNumero && Number(valor) > 0));
  const fuente = aplica ? res.fuente : 0;
  const relleno = aplica && res.relleno ? res.relleno : banda ? 3 : 0;
  const esFecha = tipo === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(valor ?? '');
  const s = estilos.usar(esFecha || esNumero ? FORMATO[tipo] : 0, fuente, relleno);
  if (vacio) return `<c r="${ref}" s="${s}"/>`; // vacía pero con borde y color de fila
  if (esFecha) return `<c r="${ref}" s="${s}"><v>${serieExcel(valor)}</v></c>`;
  if (esNumero) return `<c r="${ref}" s="${s}"><v>${Number(valor)}</v></c>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`;
}

function xmlHoja({ columnas, filas, fijarColumnas = 0, color, activa }, estilos) {
  const anchos = columnas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho ?? 14}" customWidth="1"/>`).join('');
  const encabezado = columnas
    .map((c, i) => `<c r="${letraColumna(i)}1" t="inlineStr" s="1"><is><t xml:space="preserve">${escaparXml(c.titulo)}</t></is></c>`)
    .join('');
  const cuerpo = filas
    .map((fila, f) => {
      const n = f + 2;
      return `<row r="${n}" ht="20" customHeight="1">${columnas.map((c, i) => celda(`${letraColumna(i)}${n}`, fila[i], c, f % 2 === 1, estilos)).join('')}</row>`;
    })
    .join('');
  const x = filas.length ? fijarColumnas : 0;
  const y = filas.length ? 1 : 0;
  const celdaInicio = `${letraColumna(x)}${y + 1}`;
  const panel = x && y ? 'bottomRight' : y ? 'bottomLeft' : 'topRight';
  const congelar =
    x || y
      ? `<pane${x ? ` xSplit="${x}"` : ''}${y ? ` ySplit="${y}"` : ''} topLeftCell="${celdaInicio}" activePane="${panel}" state="frozen"/><selection pane="${panel}" activeCell="${celdaInicio}" sqref="${celdaInicio}"/>`
      : '';
  const filtro = filas.length ? `<autoFilter ref="${rangoDatos(columnas, filas)}"/>` : '';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    (color ? `<sheetPr><tabColor rgb="${color}"/></sheetPr>` : '') +
    `<sheetViews><sheetView workbookViewId="0"${activa ? ' tabSelected="1"' : ''} zoomScale="110" zoomScaleNormal="110">${congelar}</sheetView></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="20" customHeight="1"/>' +
    `<cols>${anchos}</cols>` +
    `<sheetData><row r="1" ht="36" customHeight="1">${encabezado}</row>${cuerpo}</sheetData>` +
    filtro +
    '</worksheet>'
  );
}

const rangoDatos = (columnas, filas) => `A1:${letraColumna(columnas.length - 1)}${filas.length + 1}`;

function xmlEstilos(estilos) {
  const fuente = (extra, color) => `<font>${extra}<sz val="11"/><color rgb="${color}"/><name val="Calibri"/><family val="2"/></font>`;
  const relleno = (rgb) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const linea = (lado) => `<${lado} style="thin"><color rgb="${COLOR.borde}"/></${lado}>`;
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
    '<fonts count="5">' +
    fuente('', COLOR.texto) +
    fuente('<b/>', 'FFFFFFFF') +
    fuente('<b/>', COLOR.rojo) +
    fuente('<b/>', COLOR.verdeTexto) +
    fuente('<b/>', COLOR.texto) +
    '</fonts>' +
    '<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    relleno(COLOR.verde) +
    relleno(COLOR.banda) +
    relleno(COLOR.fondoAlerta) +
    relleno(COLOR.fondoDebe) +
    '</fills>' +
    `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${linea('left')}${linea('right')}${linea('top')}${linea('bottom')}<diagonal/></border></borders>` +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${estilos.lista.length}">${estilos.lista.join('')}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
  );
}

/**
 * @param {{
 *   nombre: string,
 *   columnas: { titulo: string, tipo?: 'texto'|'numero'|'entero'|'soles'|'fecha', ancho?: number, resalte?: 'debe'|'pagado'|'alerta'|'negrita' }[],
 *   filas: any[][],
 *   fijarColumnas?: number, color?: string, activa?: boolean,
 * }[]} hojas  (una celda puede ser { v, tipo?, resalte? })
 * @returns {Uint8Array} contenido del .xlsx
 */
export function crearXlsx(hojas) {
  const nombres = nombresHojas(hojas);
  const activa = Math.max(0, hojas.findIndex((h) => h.activa));
  const estilos = registroEstilos();
  const xmlHojas = hojas.map((h, i) => xmlHoja({ ...h, activa: i === activa }, estilos));
  // Rango del filtro de cada hoja (Excel lo pide como nombre oculto)
  const filtros = hojas
    .map((h, i) => (h.filas.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${escaparXml(nombres[i].replace(/'/g, "''"))}'!${rangoDatos(h.columnas, h.filas).replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : ''))
    .join('');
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
      `<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships">` +
      `<bookViews><workbookView activeTab="${activa}"/></bookViews><sheets>` +
      nombres.map((n, i) => `<sheet name="${escaparXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets>' +
      (filtros ? `<definedNames>${filtros}</definedNames>` : '') +
      '</workbook>',
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<Relationships xmlns="${ns}/package/2006/relationships">` +
      hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${hojas.length + 1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>',
    'xl/styles.xml': xmlEstilos(estilos),
  };
  xmlHojas.forEach((x, i) => (archivos[`xl/worksheets/sheet${i + 1}.xml`] = x));
  return zipSync(Object.fromEntries(Object.entries(archivos).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
