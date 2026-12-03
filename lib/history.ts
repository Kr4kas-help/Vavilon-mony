// История месяцев: сколько человек отложил на деле, а не по текущему плану.
//
// Раньше накопления считались как «взнос × число отметок зарплаты», где взнос
// брался из сегодняшних настроек. Из-за этого при смене процентов прошлые
// месяцы пересчитывались задним числом: было отложено 42 000 ₽, человек ставил
// 5% на подушку — и история показывала 3 000 ₽. Здесь за каждый месяц пишется
// снимок «сколько зарплаты, расходов и долей было тогда», и он больше не меняется.

import { buildPlan } from "./plan";
import { monthKey } from "./month";
import type { MonthSnapshot, Profile, SalaryMark } from "./types";

export type { MonthSnapshot };

// Снимок месяца по плану на этот месяц. Доли берём из настроек, а суммы — из
// первого месяца плана: ровно то, что человек видел на экране в том месяце.
export function makeSnapshot(p: Profile, month: string = monthKey()): MonthSnapshot {
  const plan = buildPlan(p, month);
  const row = plan.ok ? plan.rows[0] : undefined;
  const owed = p.debts.reduce((s, d) => s + Math.max(0, d.balance), 0);
  const shareOf = (key: string) => {
    const s = plan.shares.find((x) => x.key === key);
    return s ? Math.round(s.pct) : 0;
  };
  const free = Math.max(0, plan.basis - p.mandatory - p.debts.reduce((s, d) => s + Math.max(0, d.monthly), 0));
  const pctOfFree = (rub: number) => (free > 0 ? Math.round((rub / free) * 100) : 0);

  return {
    month,
    basis: Math.round(plan.basis),
    mandatory: Math.round(p.mandatory),
    debtPct: pctOfFree(row ? row.debts : 0),
    reservePct: pctOfFree(row ? row.reserve : 0),
    wishesPct: pctOfFree(row ? row.wishes : 0),
    growthPct: pctOfFree(row ? row.growth : 0),
    debtLeft: Math.round(owed),
    savedReserve: Math.max(0, Math.round(row ? row.reserve : 0)),
    savedWishes: Math.max(0, Math.round(row ? row.wishes : 0)),
    at: Date.now(),
  };
}

// Поставить или заменить снимок за месяц. Храним последние 24 месяца.
export function putSnapshot(history: MonthSnapshot[], snap: MonthSnapshot): MonthSnapshot[] {
  return [snap, ...history.filter((h) => h.month !== snap.month)]
    .sort((a, b) => (a.month < b.month ? 1 : -1))
    .slice(0, 24);
}

// Отметка зарплаты ставится один раз за месяц, но суммы к ней могут прийти
// позже: сначала отметили, потом указали расходы, потом поменяли доли.
// Поэтому снимок обновляем при каждом изменении и только если месяц не прошёл.
export function syncSnapshot(
  p: Profile,
  patch: Partial<Profile>,
  now: string = monthKey(),
): MonthSnapshot[] {
  const history = p.history ?? [];
  // Снимок пишется только за текущий месяц: прошлые месяцы уже случились,
  // и новые записи там появляться не должны.
  const next: Profile = { ...p, ...patch };
  // Снимок имеет смысл только когда человек отметил зарплату в этом месяце.
  const hasMark = (next.salaryMarks ?? []).some((m) => m.month === now && m.amount > 0);
  if (!hasMark) return history;
  return putSnapshot(history, makeSnapshot(next, now));
}

// Сумма, отложенная человеком на деле: сумма снимков тех месяцев, за которые
// есть отметка зарплаты. Нет снимка (старые данные) — берём текущий взнос.
export function savedFrom(
  p: Profile,
  field: "savedReserve" | "savedWishes",
  now: string = monthKey(),
): { total: number; months: number; planned: number } {
  const marks: SalaryMark[] = p.salaryMarks ?? [];
  const history = p.history ?? [];
  const marked = marks.filter((m) => m.month <= now && m.amount > 0);
  let total = 0;
  let months = 0;
  for (const m of marked) {
    const h = history.find((x) => x.month === m.month);
    if (h) {
      total += h[field];
      months += 1;
    }
  }
  // Месяцы, о которых снимка нет, считаем по текущему плану — это ближе к правде,
  // чем ноль, и честно подписано в интерфейсе как «по текущему плану».
  const plan = buildPlan(p, now);
  const row = plan.ok ? plan.rows[0] : undefined;
  const planned = field === "savedReserve" ? row?.reserveTotal ?? 0 : row?.wishSaved ?? 0;
  const fallbackMonths = Math.max(0, marked.length - months);
  return {
    total: total + planned * fallbackMonths,
    months: marked.length,
    planned,
  };
}

// Что происходило в прошлые месяцы — для списка под ползунком.
export function historyRows(p: Profile, now: string = monthKey()): MonthSnapshot[] {
  return (p.history ?? []).filter((h) => h.month < now).slice(0, 3);
}
