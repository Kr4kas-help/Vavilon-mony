// Прогресс по трём направлениям для главного экрана: долги, подушка, цели.
// Суммы берутся из того же buildPlan, что и раздел «Мои финансы», чтобы цифры не расходились.

import { buildPlan, months, planPercents, type Plan } from "./plan";
import { ALLOC_LABEL } from "./allocation";
import { rub, totalIncome, uid, type Profile, type SalaryMark } from "./types";
import { monthKey, monthLabel } from "./month";
import { savedFrom } from "./history";

export type TrackKind = "debts" | "reserve" | "goals";

export type Track = {
  kind: TrackKind;
  title: string;
  // Сколько закрыто / накоплено по плану на этот месяц.
  current: number;
  // Сколько всего нужно: остаток долгов, целевая подушка, сумма целей.
  target: number;
  // Сколько уходит на направление в этом месяце (с учётом отметки зарплаты).
  monthly: number;
  // Досрочное погашение — только для долгов.
  extra: number;
  // Процент выполнения цели, 0–100.
  pct: number;
  // Доля направления от дохода, %.
  share: number;
  status: "ok" | "behind" | "done" | "empty";
  note: string;
};

export type BudgetLine = { key: string; label: string; rub: number; pct: number };

export type Budget = {
  // Есть ли доход: без него ползунки пустые.
  ok: boolean;
  income: number;
  // На что опираемся: отметка зарплаты или доход из анкеты.
  basis: number;
  basisSource: "mark" | "income";
  mark: SalaryMark | null;
  currentMonth: string;
  // Сколько месяцев зарплата уже отмечена — по нему оцениваем накопления.
  markedMonths: number;
  // Сколько месяцев учтено по снимкам истории: их цифры уже не меняются.
  historyMonths: number;
  // Свободно после обязательных расходов и платежей по графику.
  free: number;
  debtExtra: number;
  tracks: Track[];
  lines: BudgetLine[];
  tip: string | null;
  plan: Plan;
};

export { monthKey, monthLabel } from "./month";

// Короткая запись для отметки: «Ноябрь 2026 · 65 000 ₽».
export const markLabel = (m: SalaryMark) => `${monthLabel(m.month)} · ${rub(m.amount)}`;

// Одна отметка на месяц: новая заменяет старую за этот же месяц. Храним последние 24.
export function addSalaryMark(marks: SalaryMark[], month: string, amount: number): SalaryMark[] {
  const next: SalaryMark = { id: uid(), month, amount: Math.max(0, Math.round(amount)), at: Date.now() };
  return [next, ...marks.filter((m) => m.month !== month)].slice(0, 24);
}

export function removeSalaryMark(marks: SalaryMark[], month: string): SalaryMark[] {
  return marks.filter((m) => m.month !== month);
}

const pct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : 0);
const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function buildBudget(p: Profile, now: string = monthKey()): Budget {
  // План уже считает от нужной базы: отметка зарплаты или доход из анкеты.
  // Здесь ничего не пересчитываем, иначе цифры разойдутся с «Моими финансами».
  const plan = buildPlan(p, now);
  const income = totalIncome(p);
  const currentMonth = now;
  const marks = p.salaryMarks ?? [];
  const mark = marks.find((m) => m.month === currentMonth) ?? null;
  const basis = plan.basis;
  const basisSource: Budget["basisSource"] = plan.basisSource;

  const row = plan.ok ? plan.rows[0] : undefined;
  const owed = p.debts.reduce((s, d) => s + Math.max(0, d.balance), 0);
  const minPay = p.debts.reduce((s, d) => s + Math.max(0, d.monthly), 0);
  const obligations = p.mandatory + minPay;
  const money = (v: number) => Math.max(0, Math.round(v));

  const debtMonthPlan = row ? row.debts : 0;
  const debtExtraPlan = Math.max(0, debtMonthPlan - minPay);
  const reserveMonthPlan = row ? row.reserve : 0;
  const goalsMonthPlan = row ? row.wishes : 0;
  // Прогресс накоплений оцениваем по отметкам зарплаты: сколько месяцев человек уже отложил по плану.
  // Если отметок нет, считаем один месяц — тот, что заложен планом на текущий.
  const markedMonths = marks.filter((m) => m.month <= currentMonth && m.amount > 0).length;
  // Накопления — сумма снимков прошлых месяцев плюс текущий план.
  // Так результат не обнуляется при смене процентов в настройках и не
  // пересчитывается задним числом: что отложено, то отложено.
  const reserveHistory = markedMonths > 0 ? savedFrom(p, "savedReserve", currentMonth) : { total: 0, months: 0 };
  const goalsHistory = markedMonths > 0 ? savedFrom(p, "savedWishes", currentMonth) : { total: 0, months: 0 };
  const reserveSaved = Math.max(0, Math.round(reserveHistory.total));
  const goalsSaved = Math.max(0, Math.round(goalsHistory.total));
  // Сколько месяцев реально копили — для честной подписи под целью.
  const savingMonths = markedMonths;
  const historyMonths = (p.history ?? []).filter((h) => h.month <= currentMonth).length;

  const freePlan = Math.max(0, income - obligations);
  const freeFact = Math.max(0, basis - obligations);
  const notEnough = basis > 0 && basis < obligations;
  // Проценты в росписи считаем от суммы, которую реально надо распределить.
  const denom = Math.max(basis, obligations, 1);

  // Долги: стартом считаем либо сохранённую сумму, либо текущий остаток на первом показе.
  const debtStart = p.debtStart && p.debtStart > 0 ? Math.max(p.debtStart, owed) : owed;
  const debtPaid = Math.max(0, debtStart - owed);
  const monthsLeftDebt = !plan.ok ? null : plan.debtFreeIn;

  const debts: Track = {
    kind: "debts",
    title: "Долги",
    current: debtPaid,
    target: debtStart,
    monthly: money(debtMonthPlan),
    extra: money(debtExtraPlan),
    // Нет долгов — нечего показывать на полосе: пустой трек вместо обманчивых 100%.
    pct: owed <= 0.5 ? 0 : debtStart > 0 ? clampPct(pct(debtPaid, debtStart)) : 0,
    share: planPercents(p).debt,
    status: owed <= 0.5 ? "empty" : notEnough ? "behind" : "ok",
    note: owed > 0
      ? `Осталось ${rub(owed)}: по графику ${rub(minPay)}` + (debtExtraPlan > 0.5 ? ` и досрочно ${rub(money(debtExtraPlan))}` : "")
      : "Долгов нет — доля переходит подушке и целям",
  };

  const reserveTarget = Math.max((p.mandatory > 0 ? p.mandatory : Math.max(income * 0.5, 10_000)) * 3, 10_000);
  const reserve: Track = {
    kind: "reserve",
    title: "Подушка безопасности",
    current: reserveSaved,
    target: reserveTarget,
    monthly: money(reserveMonthPlan),
    extra: 0,
    pct: clampPct(pct(reserveSaved, reserveTarget)),
    share: planPercents(p).reserve,
    status: reserveSaved >= reserveTarget ? "done" : reserveMonthPlan <= 0.5 ? "empty" : notEnough ? "behind" : "ok",
    note:
      reserveSaved >= reserveTarget
        ? `Собрано ${rub(reserveSaved)} — можно перевести взнос в цели`
        : reserveMonthPlan <= 0.5
          ? `Цель ${rub(reserveTarget)} — три месяца жизни. Пока нечего откладывать: свободных денег нет`
          : `Цель ${rub(reserveTarget)} — три месяца жизни. Копим ${savingMonths > 0 ? savingMonths + " мес." : "с этого месяца"}` +
            (historyMonths > 0 ? `, ${historyMonths} мес. из них уже в истории` : ""),
  };

  const goalsTarget = p.wishes.reduce((s, w) => s + Math.max(0, w.cost), 0);
  const goals: Track = {
    kind: "goals",
    title: "Цели",
    current: goalsSaved,
    target: goalsTarget,
    monthly: money(goalsMonthPlan),
    extra: 0,
    pct: clampPct(pct(goalsSaved, goalsTarget)),
    share: planPercents(p).wishes,
    status: goalsTarget <= 0.5 ? "empty" : goalsSaved >= goalsTarget ? "done" : notEnough ? "behind" : "ok",
    note:
      goalsTarget > 0.5
        ? goalsMonthPlan > 0.5
          ? `${p.wishes.filter((w) => w.cost > 0).length} цел. на ${rub(goalsTarget)}, взнос ${rub(money(goalsMonthPlan))}`
          : `${p.wishes.filter((w) => w.cost > 0).length} цел. на ${rub(goalsTarget)}. Пока взноса нет — свободных денег не остаётся`
        : "Добавьте желание — посчитаем срок",
  };

  // Роспись: что и куда человек распределяет в этом месяце. Сумма строк всегда равна базе.
  const lines: BudgetLine[] = [];
  const push = (key: string, label: string, value: number, fixed = false) => {
    const rubValue = fixed ? Math.round(value) : money(value);
    if (rubValue <= 0.5) return;
    lines.push({ key, label, rub: rubValue, pct: pct(rubValue, denom) });
  };
  push("mandatory", "Жильё, еда, транспорт", p.mandatory, true);
  push("debtMin", "Платежи по долгам по графику", minPay, true);
  push("debtExtra", ALLOC_LABEL.debt, debtExtraPlan);
  push("reserve", ALLOC_LABEL.reserve, reserveMonthPlan);
  push("wishes", ALLOC_LABEL.wishes, goalsMonthPlan);
  push("growth", ALLOC_LABEL.growth, row ? row.growth : 0);

  const tip = income <= 0
    ? "Укажите доход в разделе «Мои финансы», и ползунки начнут показывать прогресс."
    : !plan.ok
      ? plan.tips[0] ?? "Обязательные расходы и платежи по долгам занимают весь доход. Это сигнал, с чего начать."
      : notEnough
        ? `Отметка ${rub(basis)} меньше обязательных расходов и платежей (${rub(obligations)}). Проверьте сумму.`
        : null;

  return {
    ok: plan.ok && income > 0,
    income,
    basis,
    basisSource,
    mark,
    currentMonth,
    markedMonths,
    historyMonths,
    free: basisSource === "mark" ? freeFact : freePlan,
    debtExtra: money(debtExtraPlan),
    tracks: [debts, reserve, goals],
    lines,
    tip,
    plan,
  };
}

// Сколько осталось до цели — подсказка под ползунком.
export function monthsLeft(t: Track, b?: Budget): string | null {
  if (t.target <= 0 || t.current >= t.target) return null;
  if (t.kind === "debts" && b?.plan.ok && b.plan.debtFreeIn !== null) return months(b.plan.debtFreeIn);
  if (t.monthly <= 0) return null;
  return months(Math.ceil((t.target - t.current) / t.monthly));
}
