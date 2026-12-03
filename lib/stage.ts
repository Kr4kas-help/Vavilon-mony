// Стадия пути «Из долгов — к мечте» по реальным данным человека,
// а не по номеру шага анкеты. Пять этапов:
//   0 Понять ситуацию — есть анкета (возраст) и доход
//   1 Навести порядок — заполнены обязательные расходы, долги и есть план
//   2 Закрыть долги    — есть долги, гасим их; закрыты все — этап пройден
//   3 Создать запас    — подушка собрана (три месяца обязательных расходов)
//   4 Начать копить    — есть цели и на них уже откладывается

import type { Profile } from "./types";

export type StageId = "understand" | "order" | "debts" | "reserve" | "saving";

export type StageInfo = {
  // 0..4 — где человек находится сейчас.
  current: number;
  // Какие этапы уже пройдены (0..current-1).
  doneBefore: number;
  // Сколько процентов внутри текущего этапа.
  within: number;
  // Чего не хватает, чтобы перейти на следующий этап.
  next: string | null;
  // Короткое пояснение, почему человек именно здесь.
  reason: string;
};

export const STAGE_IDS: StageId[] = ["understand", "order", "debts", "reserve", "saving"];

export function buildStage(
  p: Profile,
  ctx: {
    owed: number;
    // Сколько долгов было на старте — чтобы показать, сколько уже закрыто.
    owedStart: number;
    income: number;
    free: number;
    planOk: boolean;
    reserveSaved: number;
    reserveTarget: number;
    wishSaved: number;
    wishTarget: number;
  },
): StageInfo {
  const hasBase = p.ageGroup !== null && ctx.income > 0;
  const hasOrder = hasBase && p.mandatory > 0 && ctx.planOk;
  const hasDebt = ctx.owed > 0.5;
  const reserveReady = ctx.reserveTarget > 0 && ctx.reserveSaved >= ctx.reserveTarget * 0.999;
  const savingStarted = ctx.wishTarget > 0.5 && ctx.wishSaved > 0.5;

  // 0. Ещё не заполнено главное: кто вы и сколько приходит.
  if (!hasOrder) {
    const parts: string[] = [];
    if (p.ageGroup === null) parts.push("заполнить анкету");
    if (ctx.income <= 0) parts.push("указать доход");
    if (p.mandatory <= 0) parts.push("вписать обязательные расходы");
    if (p.debts.length === 0) parts.push("добавить долги, если они есть");
    const within = Math.round(((hasBase ? 1 : 0) + (p.mandatory > 0 ? 1 : 0) + (p.debts.length > 0 ? 1 : 0)) / 3 * 100);
    return {
      current: hasBase ? 1 : 0,
      doneBefore: hasBase ? 1 : 0,
      within: hasBase ? Math.min(90, within) : Math.max(0, within),
      next: parts[0] ? `Чтобы двигаться дальше: ${parts.join(", ")}.` : null,
      reason: hasBase
        ? "Доход указан, осталось навести порядок в расходах и платежах."
        : "Пока не хватает данных, чтобы построить план.",
    };
  }

  // 1/2. Есть долги — значит, этап «Закрыть долги».
  // Процент внутри этапа — сколько долга уже закрыто от суммы на старте.
  if (hasDebt) {
    const start = Math.max(ctx.owedStart, ctx.owed);
    const paid = Math.max(0, start - ctx.owed);
    const within = start > 0 ? Math.min(99, Math.round((paid / start) * 100)) : 0;
    return {
      current: 2,
      doneBefore: 2,
      within,
      next: "Следующий этап — собрать подушку на три месяца расходов.",
      reason:
        paid > 1
          ? `Гасите долги: закрыто ${fmt(paid)} из ${fmt(start)}, осталось ${fmt(ctx.owed)}.`
          : `Гасите долги: осталось ${fmt(ctx.owed)}. Начните с платежей по графику.`,
    };
  }

  // 3. Долгов нет — собираем подушку.
  if (!reserveReady) {
    const pct = ctx.reserveTarget > 0 ? Math.min(99, Math.round((ctx.reserveSaved / ctx.reserveTarget) * 100)) : 0;
    return {
      current: 3,
      doneBefore: 3,
      within: pct,
      next: "Следующий этап — начать копить на цели.",
      reason:
        ctx.reserveTarget > 0
          ? `Подушка: ${fmt(ctx.reserveSaved)} из ${fmt(ctx.reserveTarget)}.`
          : "Долгов нет — можно собирать подушку.",
    };
  }

  // 4. Подушка есть — копим на цели.
  const pct = ctx.wishTarget > 0 ? Math.min(100, Math.round((ctx.wishSaved / ctx.wishTarget) * 100)) : 0;
  return {
    current: 4,
    doneBefore: 4,
    within: savingStarted ? pct : 0,
    next: null,
    reason:
      ctx.wishTarget > 0
        ? `Копите на цели: ${fmt(ctx.wishSaved)} из ${fmt(ctx.wishTarget)}.`
        : "Добавьте цель — и начнём копить.",
  };
}

const fmt = (n: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(n)) + " ₽";
