"use client";

// Карточка «Практика» на главной: человек быстро отмечает траты за сегодня и сразу
// видит, сколько из них обязательные, а сколько можно было не делать.
// Полный разбор выписки остаётся отдельным путём — здесь только быстрый ввод.

import Link from "next/link";
import { useMemo, useState } from "react";
import { useProfile } from "@/lib/store";
import { rub, uid, type Expense, type ExpenseCategory } from "@/lib/types";
import { categoryLabels, guessCategory, summarize } from "@/lib/spending";
import { tap } from "@/lib/tg";

// Склонение: 1 запись, 2 записи, 5 записей.
const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

const QUICK: { name: string; category: ExpenseCategory; necessary: boolean }[] = [
  { name: "Продукты", category: "food", necessary: true },
  { name: "Проезд", category: "transport", necessary: true },
  { name: "Жильё и связь", category: "housing", necessary: true },
  { name: "Кафе и доставка", category: "cafe", necessary: false },
  { name: "Покупки", category: "shopping", necessary: false },
  { name: "Развлечения", category: "fun", necessary: false },
];

export default function PracticeCard() {
  const { profile: p, update, ready } = useProfile();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [necessary, setNecessary] = useState(true);
  const [saved, setSaved] = useState(false);
  if (!ready) return null;

  const s = useMemo(() => summarize(p.expenses), [p.expenses]);
  const today = p.expenses.filter((x) => x.amount > 0);
  const dirty = today.filter((x) => !x.necessary);

  const add = (n: string, a: number, nec: boolean, cat?: ExpenseCategory) => {
    const value = Math.max(0, Math.round(a));
    if (!n.trim() || value <= 0) return;
    const item: Expense = {
      id: uid(),
      name: n.trim().slice(0, 60),
      amount: value,
      category: cat ?? guessCategory(n),
      necessary: nec,
    };
    update({ expenses: [...p.expenses, item] });
    setSaved(true);
    tap();
  };

  const submit = () => {
    add(name, Number(amount.replace(/[^\d]/g, "")) || 0, necessary);
    setName("");
    setAmount("");
  };

  const flip = (id: string) =>
    update({ expenses: p.expenses.map((x) => (x.id === id ? { ...x, necessary: !x.necessary } : x)) });

  const remove = (id: string) => update({ expenses: p.expenses.filter((x) => x.id !== id) });

  return (
    <section className="card practice" aria-labelledby="practice-h">
      <div className="practice-head">
        <h3 id="practice-h">Практика: траты за сегодня</h3>
        <span className="practice-count">
          {today.length > 0 ? `${today.length} ${plural(today.length, "запись", "записи", "записей")}` : "пока пусто"}
        </span>
      </div>

      {today.length === 0 && !open && (
        <p className="practice-lead">
          Запишите пару трат — и сразу увидите, сколько ушло на нужное, а сколько можно было не тратить.
        </p>
      )}

      {today.length > 0 && (
        <>
          <ul className="practice-list">
            {today.slice(-6).reverse().map((x) => (
              <li key={x.id} className={"practice-item" + (x.necessary ? "" : " practice-item-waste")}>
                <button
                  type="button"
                  className="practice-flag"
                  aria-pressed={x.necessary}
                  aria-label={
                    x.necessary ? `${x.name}: нужная трата, сделать лишней` : `${x.name}: лишняя, сделать нужной`
                  }
                  onClick={() => flip(x.id)}
                  title={x.necessary ? "Нужная — нажмите, если была лишней" : "Лишняя — нажмите, если была нужной"}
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

          <div className="practice-summary" aria-live="polite">
            <span>
              Нужное <b>{rub(s.necessary)}</b>
            </span>
            <span className={dirty.length > 0 ? "practice-waste" : ""}>
              Лишнее <b>{rub(s.waste)}</b>
            </span>
          </div>
          {dirty.length > 0 && (
            <p className="practice-hint">
              Без этих трат осталось бы {rub(s.waste)}. Перенесите эту сумму в подушку — и она уже не уйдёт.
            </p>
          )}
        </>
      )}

      {open ? (
        <div className="practice-form">
          <div className="practice-quick">
            {QUICK.map((q) => (
              <button
                key={q.name}
                type="button"
                className="practice-chip"
                onClick={() => {
                  add(q.name, Number(amount.replace(/[^\d]/g, "")) || 0, q.necessary, q.category);
                  setAmount("");
                }}
                disabled={!amount}
                title={amount ? `Записать «${q.name}» на ${amount} ₽` : "Сначала введите сумму"}
              >
                {q.name}
              </button>
            ))}
          </div>

          <div className="practice-row">
            <input
              className="field"
              placeholder="На что потратили"
              value={name}
              aria-label="На что потратили"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
            <input
              className="field practice-amount"
              placeholder="₽"
              inputMode="numeric"
              value={amount}
              aria-label="Сумма в рублях"
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </div>

          <div className="practice-toggle" role="group" aria-label="Была ли трата необходимой">
            <button type="button" aria-pressed={necessary} onClick={() => setNecessary(true)}>
              Нужное
            </button>
            <button type="button" aria-pressed={!necessary} onClick={() => setNecessary(false)}>
              Лишнее
            </button>
          </div>

          <div className="practice-actions">
            <button type="button" className="btn btn-primary" onClick={submit} disabled={!name || !amount}>
              Записать
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              Свернуть
            </button>
          </div>
        </div>
      ) : (
        <div className="practice-actions">
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
            {today.length > 0 ? "Добавить трату" : "Записать трату"}
          </button>
          <Link href="/review" className="btn btn-ghost">
            Разобрать выписку
          </Link>
        </div>
      )}

      {saved && today.length > 0 && (
        <p className="practice-saved" aria-live="polite">
          Сохранено · <Link href="/practice">вся история трат</Link>
        </p>
      )}
    </section>
  );
}
