"use client";

// Быстрый старт: три цифры — и человек сразу видит, в чём суть приложения.
//
// Показываем, пока профиль пустой (ни дохода, ни расходов, ни долгов, ни целей).
// Считаем теми же функциями, что и настоящий план, поэтому цифры не расходятся.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/lib/store";
import { buildPlan, months } from "@/lib/plan";
import { rub, totalIncome, uid, emptyProfile, type Profile, type Wish } from "@/lib/types";
import { quoteOfDay } from "@/lib/wisdom";
import { tap } from "@/lib/tg";
import { NumberField } from "./Choices";

const money = (n: number) => rub(Math.round(n));

export default function StartHere() {
  const { profile: p, update, ready } = useProfile();
  const [goal, setGoal] = useState("");
  const [goalCost, setGoalCost] = useState(0);
  const [wanted, setWanted] = useState(false);
  const box = useRef<HTMLElement | null>(null);
  const first = useRef<HTMLInputElement | null>(null);

  // Экскурсия оставила просьбу: сразу подводим к форме и ставим курсор в первое поле.
  useEffect(() => {
    let asked = false;
    try {
      asked = sessionStorage.getItem("mw:start:v1") === "1";
      if (asked) sessionStorage.removeItem("mw:start:v1");
    } catch {}
    if (!asked) return;
    setWanted(true);
    const t = setTimeout(() => {
      box.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      first.current?.focus({ preventScroll: true });
    }, 250);
    return () => clearTimeout(t);
  }, []);

  const income = totalIncome(p);
  const hasGoal = goal.trim().length > 0 && goalCost > 0;

  // Черновик для живого расчёта: настоящий профиль не трогаем, пока не сохранили.
  const draft: Profile = useMemo(
    () => ({
      ...emptyProfile,
      income: p.income,
      mandatory: p.mandatory,
      wishes: hasGoal ? [{ id: "draft", name: goal.trim(), cost: goalCost, months: null }] : [],
    }),
    [p.income, p.mandatory, hasGoal, goal, goalCost],
  );
  const plan = useMemo(() => buildPlan(draft), [draft]);

  if (!ready) return null;

  // Мастер нужен только тому, кто ещё не проходил анкету и не давал цифры.
  // «Быстрый старт» отмечаем флагом quickStart: анкета остаётся на шаге 0,
  // ответы за человека система не подставляет — он проходит её сам.
  const fresh = p.step === 0 && !p.quickStart && p.wishes.length === 0 && p.debts.length === 0;
  if (!fresh) return null;

  const free = income - p.mandatory;
  const tight = income > 0 && free <= 0;
  const reserve = plan.shares.find((s) => s.key === "reserve")?.rub ?? 0;
  const wishes = plan.shares.find((s) => s.key === "wishes")?.rub ?? 0;
  const reached = plan.wishes[0]?.reachedIn ?? null;
  const rule = quoteOfDay();

  const save = () => {
    if (income <= 0) return;
    const q: Wish[] = hasGoal ? [{ id: uid(), name: goal.trim(), cost: goalCost, months: null }] : [];
    update({
      // Сохраняем только то, что человек ввёл сам. Анкету он пройдёт отдельно —
      // ответы за него система не подставляет.
      quickStart: true,
      wishes: [...p.wishes, ...q],
    });
    tap();
  };

  return (
    <section
      ref={box}
      className={"card starthere" + (wanted ? " starthere-on" : "")}
      aria-labelledby="start-h"
    >
      <p className="starthere-kicker">С чего начать</p>
      <h1 id="start-h">Три цифры — и вы увидите свой план</h1>
      <p className="prose-line mt-2">
        Введите доход, обязательные расходы и мечту. Приложение сразу покажет, сколько остаётся свободными
        деньгами, как их правильно делить и когда исполнится задуманное.
      </p>

      <div className="starthere-fields">
        <NumberField
          label="Доход в месяц"
          value={p.income}
          onChange={(n) => update({ income: n })}
          inputRef={first}
        />
        <NumberField
          label="Обязательные расходы"
          hint="Жильё, коммуналка, еда, транспорт, лекарства."
          value={p.mandatory}
          onChange={(n) => update({ mandatory: n })}
        />
        <div className="starthere-goal">
          <span className="mb-1 block font-medium">Мечта</span>
          <span className="starthere-goal-row">
            <input
              className="field"
              placeholder="Например, отпуск"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              aria-label="Название мечты"
            />
            <NumberField
              label="Сколько стоит"
              value={goalCost}
              onChange={setGoalCost}
              suffix="₽"
            />
          </span>
        </div>
      </div>

      {income > 0 && (
        <div className="starthere-result" aria-live="polite">
          {tight ? (
            <p>
              Обязательные расходы и платежи забирают весь доход. Это и есть первое, с чего начинается план —
              сначала научиться оставлять хоть небольшую часть себе.
            </p>
          ) : (
            <>
              <p>
                Свободно <strong>{money(free)}</strong> в месяц. Вот как их делить:
              </p>
              <ul className="starthere-shares">
                {plan.shares
                  .filter((s) => s.key === "reserve" || s.key === "wishes" || s.key === "debtExtra")
                  .map((s) => (
                    <li key={s.key}>
                      <span>{s.label}</span>
                      <strong>{money(s.rub)}</strong>
                    </li>
                  ))}
              </ul>
              {hasGoal && reached ? (
                <p className="starthere-note">
                  «{goal.trim()}» накопится через <strong>{months(reached)}</strong> — если откладывать{" "}
                  {money(wishes)} в месяц.
                </p>
              ) : (
                <p className="starthere-note">
                  Добавьте мечту с ценой — покажем срок, за который она накопится.
                </p>
              )}
              {reserve > 0 && (
                <p className="starthere-note">
                  Подушка к концу года: около <strong>{money(reserve * 12)}</strong>. Это деньги на случай
                  потери работы или болезни.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {tight && (
        <ul className="prose-line mt-4 list-disc space-y-1 pl-5">
          {plan.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={save}
          disabled={income <= 0}
          style={{ opacity: income > 0 ? 1 : 0.5 }}
        >
          Показать мой план
        </button>
        <Link href="/path" className="btn btn-ghost">
          Пройти анкету полностью
        </Link>
      </div>
      <p className="starthere-rule">«{rule.text}»</p>
    </section>
  );
}
