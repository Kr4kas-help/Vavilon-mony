// Единый источник истины для долей бюджета: и «Настройки», и «Мои финансы», и главная
// считают проценты одной функцией. Проценты — от свободных денег, то есть от того,
// что осталось после обязательных расходов и минимальных платежей по долгам.

import type { Allocation, Profile } from "./types";

export type AllocKey = "debt" | "reserve" | "wishes" | "growth";

export const ALLOC_KEYS: AllocKey[] = ["debt", "reserve", "wishes", "growth"];

export const ALLOC_LABEL: Record<AllocKey, string> = {
  debt: "Досрочное погашение долгов",
  reserve: "Подушка безопасности",
  wishes: "Цели и мечты",
  growth: "Рост: вклады и инвестиции",
};

export const ALLOC_SHORT: Record<AllocKey, string> = {
  debt: "Досрочно в долги",
  reserve: "Подушка",
  wishes: "Цели",
  growth: "Рост",
};

// Что из долей реально работает при текущих данных.
export type AllocContext = { hasDebt: boolean; hasWishes: boolean };

export function allocContext(p: Profile): AllocContext {
  return {
    hasDebt: p.debts.some((d) => d.balance > 0.5),
    hasWishes: p.wishes.some((w) => w.cost > 0),
  };
}

export const DEFAULT_ALLOCATION: Allocation = { mandatory: 0, debt: 70, reserve: 20, wishes: 10, growth: 0 };

// Доли, которые участвуют в расчёте. Погашенный долг или отсутствие целей освобождают долю.
export function weightsOf(a: Allocation, ctx: AllocContext): Record<AllocKey, number> {
  return {
    debt: ctx.hasDebt ? Math.max(0, a.debt) : 0,
    reserve: Math.max(0, a.reserve),
    wishes: ctx.hasWishes ? Math.max(0, a.wishes) : 0,
    growth: Math.max(0, a.growth),
  };
}

export function sumWeights(w: Record<AllocKey, number>): number {
  return ALLOC_KEYS.reduce((s, k) => s + w[k], 0);
}

// Проценты для показа: нормированы к 100 и округлены, остаток от округления уходит старшей доле.
export function effectivePercents(w: Record<AllocKey, number>): Record<AllocKey, number> {
  const total = sumWeights(w);
  const out: Record<AllocKey, number> = { debt: 0, reserve: 0, wishes: 0, growth: 0 };
  if (total <= 0) {
    // Долей нет — всё свободное уходит в подушку, как и считает план.
    out.reserve = 100;
    return out;
  }
  let used = 0;
  for (const k of ALLOC_KEYS) {
    out[k] = Math.round((w[k] / total) * 100);
    used += out[k];
  }
  const diff = 100 - used;
  if (diff !== 0) {
    // Правим самую крупную долю, чтобы сумма была ровно 100.
    const big = ALLOC_KEYS.reduce((a, b) => (out[a] >= out[b] ? a : b));
    out[big] = Math.max(0, out[big] + diff);
  }
  return out;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

// Пользователь меняет одну долю — остальные подстраиваются, сумма всегда 100.
// Погашенный долг и отсутствие целей в распределении не участвуют.
export function setShare(a: Allocation, key: AllocKey, value: number, ctx: AllocContext): Allocation {
  const active = ALLOC_KEYS.filter((k) => k === key || (k === "reserve" ? true : weightsOf(a, ctx)[k] > 0));
  const v = clamp(value);

  // Меняем единственную активную долю — она забирает всё.
  if (active.length === 1) return { ...a, [key]: 100 } as Allocation;

  const others = active.filter((k) => k !== key);
  const restSum = others.reduce((s, k) => s + Math.max(0, a[k]), 0);
  const target = 100 - v;
  const next = { ...a } as Allocation;

  // Остальные доли делят остаток в текущей пропорции.
  let assigned = 0;
  for (const k of others) {
    const base = restSum > 0 ? Math.max(0, a[k]) / restSum : 1 / others.length;
    next[k] = Math.round(base * target);
    assigned += next[k];
  }
  next[key] = v;

  // Округление могло дать 99 или 101 — подгоняем самую крупную соседнюю долю.
  const total = active.reduce((s, k) => s + next[k], 0);
  if (total !== 100) {
    const big = others.reduce((x, y) => (next[x] >= next[y] ? x : y));
    next[big] = Math.max(0, next[big] + (100 - total));
  }

  // Неактивные доли обнуляем, чтобы в форме не висели проценты, которые никуда не идут.
  for (const k of ALLOC_KEYS) if (!active.includes(k)) next[k] = 0;
  return next;
}

// Что значит доля в рублях: свободные деньги × процент.
export function rubFromShare(free: number, pct: number): number {
  return Math.max(0, Math.round((free * pct) / 100));
}

// Какие доли сейчас участвуют в плане — для подписи в «Моих финансах».
export function activeAllocKeys(p: Profile): AllocKey[] {
  const ctx = allocContext(p);
  const out: AllocKey[] = [];
  if (ctx.hasDebt) out.push("debt");
  out.push("reserve");
  if (ctx.hasWishes) out.push("wishes");
  if (p.goals.includes("grow")) out.push("growth");
  return out;
}

// Старые профили хранили веса 50/35/10/5, включая бесполезный mandatory.
// Переводим их в новые проценты от свободных денег один раз, при загрузке профиля.
const LEGACY: Record<string, [number, number, number, number, number]> = {
  "50/35/10/5/0": [0, 70, 20, 10, 0],
  "50/35/10/5": [0, 70, 20, 10, 0],
};

export function migrateAllocation(a: Allocation | undefined | null): Allocation {
  const base: Allocation = { ...DEFAULT_ALLOCATION, ...(a || {}) };
  const key = [base.mandatory, base.debt, base.reserve, base.wishes, base.growth].join("/");
  const mapped = LEGACY[key];
  if (!mapped) return { ...base, mandatory: 0 };
  return { mandatory: 0, debt: mapped[1] ?? 70, reserve: mapped[2] ?? 20, wishes: mapped[3] ?? 10, growth: mapped[4] ?? 0 };
}
