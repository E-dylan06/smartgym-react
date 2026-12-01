// Las fechas SQL DATE representan días de calendario, no instantes UTC.
export function calendarKey(value) {
  if (typeof value === 'string') return value.slice(0, 10);
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return '';
  return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
}
export function calendarDate(value) {
  const [y,m,d] = calendarKey(value).split('-').map(Number);
  return new Date(y,m-1,d,12,0,0);
}
export function attendanceStatus(mark, markedAt, reservationState) {
  if (reservationState === 'cancelada') return 'cancelada';
  if (!markedAt) return 'pendiente';
  return mark === 'si' || mark === true || mark === 1 ? 'si' : mark === 'no' ? 'no' : 'pendiente';
}
