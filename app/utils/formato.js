// Formatos para la interfaz (español de Perú). Fechas como "YYYY-MM-DD", sin horas.
const numero = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// 1450 -> "S/ 1,450.00"
export function soles(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return `S/ ${numero.format(Number(n))}`;
}

// 50 -> "S/ 50" ; 12.5 -> "S/ 12.50" (para botones y chips)
export function solesCorto(n) {
  const v = Number(n);
  return Number.isInteger(v) ? `S/ ${v.toLocaleString('en-US')}` : soles(v);
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function partes(f) {
  const [y, m, d] = f.split('-').map(Number);
  return { y, m, d };
}

// ISO 1 = lunes ... 7 = domingo
export function diaSemanaIso(f) {
  const { y, m, d } = partes(f);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

// "2026-12-21" -> "21/12"
export function fechaCorta(f) {
  if (!f) return '';
  const { m, d } = partes(f);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

// "2026-12-21" -> "21/12/26" (como en la tarjeta)
export function fechaTarjeta(f) {
  if (!f) return '';
  const { y } = partes(f);
  return `${fechaCorta(f)}/${String(y).slice(2)}`;
}

// "2026-12-21" -> "21 dic 2026"
export function fechaMedia(f) {
  if (!f) return '';
  const { y, m, d } = partes(f);
  return `${d} ${MESES[m - 1]} ${y}`;
}

// "2026-12-18" -> "Viernes 18 de diciembre"
export function fechaLarga(f) {
  if (!f) return '';
  const { m, d } = partes(f);
  return `${DIAS_SEMANA[diaSemanaIso(f) - 1]} ${d} de ${MESES_LARGOS[m - 1]}`;
}

// Fecha relativa a hoy: "hoy", "mañana", "ayer", "el jue 24/12"
export function fechaRelativa(f, hoy) {
  if (!f) return '';
  const dif = diferenciaDias(f, hoy);
  if (dif === 0) return 'hoy';
  if (dif === 1) return 'mañana';
  if (dif === -1) return 'ayer';
  return `el ${DIAS_SEMANA[diaSemanaIso(f) - 1].slice(0, 3).toLowerCase()} ${fechaCorta(f)}`;
}

export function diferenciaDias(a, b) {
  const pa = partes(a);
  const pb = partes(b);
  return Math.round((Date.UTC(pa.y, pa.m - 1, pa.d) - Date.UTC(pb.y, pb.m - 1, pb.d)) / 86_400_000);
}

export function sumarDias(f, n) {
  const { y, m, d } = partes(f);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// "Hoy" en Lima, nunca la hora del dispositivo en otra zona
export function hoyLima(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

// Próximo día de la semana (1..7) estrictamente después de f
export function proximoDiaSemana(f, iso) {
  const dif = (iso - diaSemanaIso(f) + 7) % 7 || 7;
  return sumarDias(f, dif);
}

// COB de la tarjeta: "Lunes", "16 y 01 de c/mes", "El 30 de c/mes"
export function textoPatron({ frecuencia, diaSemana, diasMes }) {
  if (frecuencia === 'SEMANAL') return `${DIAS_SEMANA[(diaSemana ?? 1) - 1]} (semanal)`;
  const dd = (n) => String(n).padStart(2, '0');
  if (frecuencia === 'QUINCENAL') {
    const [a, b] = diasMes?.length === 2 ? diasMes : [1, 16];
    return `${dd(a)} y ${dd(b)} de c/mes`;
  }
  if (frecuencia === 'MENSUAL') return `El ${dd(diasMes?.[0] ?? 1)} de c/mes`;
  return '';
}

export const RESULTADOS = {
  NO_RESPONDIO: 'No respondió',
  SIN_FECHA: 'No pudo, sin fecha',
  PROMETIO_PAGO: 'Prometió pagar',
};

// Último seguimiento en una línea: "21/12: prometió pagar el 31/12"
export function textoSeguimiento(s) {
  if (!s) return '';
  const cuando = fechaCorta(s.fecha);
  if (s.resultado === 'PROMETIO_PAGO') return `${cuando}: prometió pagar el ${fechaCorta(s.fechaPromesa)}`;
  if (s.resultado === 'NO_RESPONDIO') return `${cuando}: no respondió`;
  return `${cuando}: no pudo, sin fecha`;
}

export function textoAtraso(dias) {
  return dias === 1 ? '1 día de atraso' : `${dias} días de atraso`;
}

export const ESTADOS = { ACTIVA: 'Activo', PAGADA: 'Pagado', RECOGIDA: 'Recogido' };

// Convierte lo que escribe el usuario ("1,450.5", "50") a número con 2 decimales, o null
export function leerMonto(txt) {
  if (txt == null) return null;
  const limpio = String(txt).replace(/[sS/\s,]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  return Number(limpio);
}
