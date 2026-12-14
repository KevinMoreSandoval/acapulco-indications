export function dateKey(date: Date) { return date.toISOString().slice(0, 10); }
export function parseDate(value: string) { return new Date(`${value}T12:00:00Z`); }
export function shiftDay(value: string, amount: number) {
  const date = parseDate(value); date.setUTCDate(date.getUTCDate() + amount); return dateKey(date);
}
export function shiftMonth(value: string, amount: number) {
  const date = parseDate(value), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + amount);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last)); return dateKey(date);
}
export function calendarDays(month: string) {
  const first = `${month.slice(0, 7)}-01`;
  const offset = (parseDate(first).getUTCDay() + 6) % 7;
  const days = parseDate(shiftDay(shiftMonth(first, 1), -1)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => shiftDay(first, index - offset));
}
