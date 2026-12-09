export type AgeGroup = "young" | "adult" | "senior";
export type Family = "single" | "couple" | "family" | "single_parent";
export type IncomeType = "stable" | "flexible";
export type Source = "salary" | "pension" | "business" | "other";
export type Goal = "debt_free" | "save" | "grow";
export type Problem = "no_money" | "debts" | "no_saving" | "impulse" | "no_plan";
export type DebtKind = "credit" | "mortgage" | "installment" | "card" | "other";
export type ExpenseCategory = "food" | "housing" | "health" | "transport" | "debts" | "cafe" | "fun" | "shopping" | "other";
export type Expense = { id: string; name: string; amount: number; category: ExpenseCategory; necessary: boolean };
export type Debt = { id: string; kind: DebtKind; name: string; balance: number; monthly: number; rate: number };
export type Wish = { id: string; name: string; cost: number; months: number | null };
// Отметка «пришла зарплата»: месяц в формате 2026-11 и фактическая сумма.
export type SalaryMark = { id: string; month: string; amount: number; at: number };
// Снимок месяца: что было отложено на деле, а не по сегодняшним настройкам.
export type MonthSnapshot = {
  month: string;
  basis: number;
  mandatory: number;
  debtPct: number;
  reservePct: number;
  wishesPct: number;
  growthPct: number;
  debtLeft: number;
  savedReserve: number;
  savedWishes: number;
  at: number;
};
// Пройденный урок: id из lib/lessons/data.ts и когда закончили.
export type LessonDone = { id: string; at: number };
export type Allocation = { mandatory: number; debt: number; reserve: number; wishes: number; growth: number };
export type Profile = {
  ageGroup: AgeGroup | null; family: Family | null; source: Source | null; incomeType: IncomeType | null;
  problems: Problem[]; goals: Goal[]; income: number; partnerIncome: number; mandatory: number;
  allocation: Allocation; debts: Debt[]; wishes: Wish[]; expenses: Expense[]; reviewDone: boolean; largeText: boolean; step: number;
  // Отметки зарплаты: месяц, за который пришли деньги, и фактическая сумма. Новые — в начало.
  salaryMarks: SalaryMark[];
  // Снимки прошлых месяцев: сколько человек отложил на деле. Новые — в начало.
  history: MonthSnapshot[];
  // Сумма долгов на старте: нужна, чтобы ползунок показывал, сколько уже погашено.
  debtStart: number;
  // Человек заполнил быстрый старт («три цифры») — анкету он ещё не проходил.
  quickStart?: boolean;
  // Пройденные уроки: сохраняются, чтобы прогресс не сбрасывался между заходами.
  lessonsDone: LessonDone[];
  // От какой суммы считать план: от дохода в анкете или от фактической отметки зарплаты.
  // "mark" — раздел «Мои финансы» и главная считают от отметки за текущий месяц.
  planBasis: PlanBasis;
};

export type PlanBasis = "income" | "mark";
export const emptyProfile: Profile = {
  ageGroup: null, family: null, source: null, incomeType: null, problems: [], goals: [], income: 0, partnerIncome: 0,
  mandatory: 0, allocation: { mandatory: 50, debt: 35, reserve: 10, wishes: 5, growth: 0 }, debts: [], wishes: [], expenses: [],
  reviewDone: false, largeText: false, step: 0, salaryMarks: [], history: [], debtStart: 0, lessonsDone: [], planBasis: "mark",
};
export const uid = () => Math.random().toString(36).slice(2, 10);
export const totalIncome = (p: Profile) => p.income + (p.partnerIncome || 0);
export const rub = (n: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(n)) + " ₽";
