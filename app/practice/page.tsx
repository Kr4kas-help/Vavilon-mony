"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useProfile } from "@/lib/store";
import { rub, type Expense } from "@/lib/types";
import { categoryLabels, summarize } from "@/lib/spending";

export default function Page() {
  const { profile: p, update, ready } = useProfile();
  const s = useMemo(() => summarize(p.expenses), [p.expenses]);
  if (!ready) return null;

  const items = p.expenses.filter((x) => x.amount > 0);
  const flip = (id: string) =>
    update({ expenses: p.expenses.map((x) => (x.id === id ? { ...x, necessary: !x.necessary } : x)) });
  const remove = (id: string) => update({ expenses: p.expenses.filter((x) => x.id !== id) });
  const clear = () => update({ expenses: [] });

  // Итог по категориям: где больше всего лишнего.
  const byCat = items
    .filter((x) => !x.necessary)
    .reduce<Record<string, number>>((acc, x) => {
      acc[x.category] = (acc[x.category] ?? 0) + x.amount;
      return acc;
    }, {});
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="space-y-6">
      <div>
        <h1>Практика</h1>
        <p className="prose-line mt-2 text-ink/75">
          Здесь всё, что вы отметили: нужные траты и лишние. Нажмите на метку, чтобы поменять решение.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="card p-6">
          <h2>Пока нет записей</h2>
          <p className="prose-line mt-2 text-ink/75">
            Отметьте траты на главной — это быстрее всего. Или разберите выписку из банка: приложение разложит её
            на отдельные покупки.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-primary">
              Записать на главной
            </Link>
            <Link href="/review" className="btn btn-ghost">
              Разобрать выписку
            </Link>
          </div>
        </div>
      ) : (
        <>
          <section className="card practice" aria-labelledby="p-sum">
            <h2 id="p-sum" className="practice-head" style={{ display: "flex" }}>
              Итого
            </h2>
            <div className="practice-summary" aria-live="polite">
              <span>
                Всего <b>{rub(s.total)}</b>
              </span>
              <span>
                Нужное <b>{rub(s.necessary)}</b>
              </span>
              <span className={s.waste > 0 ? "practice-waste" : ""}>
                Лишнее <b>{rub(s.waste)}</b>
              </span>
            </div>
            {top && (
              <p className="practice-hint">
                Больше всего лишнего — «{categoryLabels[top[0] as keyof typeof categoryLabels]}»: {rub(top[1])}.
                Сократите такие траты вдвое — это {rub(top[1] / 2)} обратно в бюджет.
              </p>
            )}
          </section>

          <section aria-labelledby="p-list">
            <h2 id="p-list">Мои траты</h2>
            <ul className="practice-list mt-4">
              {items
                .slice()
                .reverse()
                .map((x: Expense) => (
                  <li key={x.id} className={"practice-item" + (x.necessary ? "" : " practice-item-waste")}>
                    <button
                      type="button"
                      className="practice-flag"
                      aria-pressed={x.necessary}
                      aria-label={x.necessary ? `${x.name}: нужная трата` : `${x.name}: лишняя трата`}
                      onClick={() => flip(x.id)}
                    >
                      {x.necessary ? "нужное" : "лишнее"}
                    </button>
                    <span className="practice-name">{x.name}</span>
                    <span className="practice-sum">{rub(x.amount)}</span>
                    <button
                      type="button"
                      className="practice-del"
                      aria-label={`Удалить ${x.name}`}
                      onClick={() => remove(x.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
            </ul>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link href="/" className="btn btn-primary">
              Добавить ещё
            </Link>
            <Link href="/review" className="btn btn-ghost">
              Разобрать выписку
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                if (window.confirm("Очистить все записанные траты?")) clear();
              }}
            >
              Очистить
            </button>
          </div>
        </>
      )}
    </div>
  );
}
