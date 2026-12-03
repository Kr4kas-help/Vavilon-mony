// Месяц в формате «2026-11» и его название. Вынесено отдельно, чтобы
// этим пользовались и план расчётов, и карточки на главной.

const MONTHS_NOM = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// «Ноябрь 2026» из 2026-11.
export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  const name = MONTHS_NOM[(m || 1) - 1] ?? "";
  return `${name} ${y}`;
}
