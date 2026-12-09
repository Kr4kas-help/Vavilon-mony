"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuth, useProfile } from "@/lib/store";
import { buildPlan } from "@/lib/plan";
import AccountPanels from "./AccountPanels";
import {
  ALLOC_KEYS,
  ALLOC_LABEL,
  allocContext,
  effectivePercents,
  rubFromShare,
  setShare,
  weightsOf,
  type AllocKey,
} from "@/lib/allocation";
import { rub, type Allocation } from "@/lib/types";

const DEFAULT: Allocation = { mandatory: 0, debt: 70, reserve: 20, wishes: 10, growth: 0 };

export default function Settings() {
  const { profile: p, update, reset, ready } = useProfile();
  const a = useAuth();
  const plan = useMemo(() => buildPlan(p), [p]);
  if (!ready) return null;

  const who = a.user?.name || a.user?.login || "Гость";
  const save =
    a.status !== "user"
      ? "Данные хранятся только на этом устройстве"
      : a.saveState === "saving"
        ? "Сохраняем…"
        : a.saveState === "error"
          ? "Не удалось сохранить. Проверьте связь."
          : "Всё сохранено в вашем аккаунте";

  const allocation: Allocation = { ...DEFAULT, ...(p.allocation || {}) };
  const ctx = allocContext(p);
  const weights = weightsOf(allocation, ctx);
  // Те же проценты, что в «Моих финансах»: от свободных денег, нормированные к 100.
  const pct = effectivePercents({ ...weights, growth: p.goals.includes("grow") ? weights.growth : 0 });
  const free = plan.ok ? plan.free : Math.max(0, plan.free);

  const change = (key: AllocKey, raw: string) => {
    const n = Number(raw.replace(/[^\d]/g, "")) || 0;
    update({ allocation: setShare(allocation, key, n, ctx) });
  };

  const inactive: string[] = [];
  if (!ctx.hasDebt) inactive.push("долгов нет — доля досрочного погашения не работает");
  if (!ctx.hasWishes) inactive.push("целей нет — доля целей ждёт, пока вы их добавите");
  if (!p.goals.includes("grow")) inactive.push("рост не выбран в анкете");

  const rows = ALLOC_KEYS.filter((k) => (k === "growth" ? p.goals.includes("grow") : true));

  return (
    <div className="space-y-6">
      <h1>Настройки</h1>

      <section className="card p-5">
        <h2>Аккаунт</h2>
        <p className="mt-2">
          <strong>{who}</strong>
          {a.user?.username && <span className="ml-2 text-ink/60">@{a.user.username}</span>}
          {a.user?.tg && !a.user?.username && <span className="ml-2 text-ink/60">· привязан Telegram</span>}
        </p>
        <p className="mt-1 text-ink/70" aria-live="polite">
          {save}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {a.status === "user" ? (
            <button type="button" className="btn btn-ghost" onClick={a.logout}>
              Выйти
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={a.toAuth}>
              Войти или создать аккаунт
            </button>
          )}
        </div>
      </section>

      {a.status === "user" && <AccountPanels />}

      <section className="card p-5">
        <h2>Экскурсия по приложению</h2>
        <p className="prose-line mt-2 text-ink/75">
          Короткие подсказки по иконкам: что где лежит и зачем нужно.
        </p>
        <button
          type="button"
          className="btn btn-ghost mt-4"
          onClick={() => window.dispatchEvent(new Event("mw:tour:start"))}
        >
          Пройти экскурсию снова
        </button>
      </section>

      <section className="card p-5" aria-labelledby="shares-h">
        <h2 id="shares-h">Доли бюджета</h2>
        <p className="prose-line mt-2 text-ink/75">
          Проценты считаются от свободных денег — того, что остаётся после обязательных расходов и платежей по
          долгам. Ровно эти же проценты и суммы показывает раздел «Мои финансы» и главная страница.
        </p>

        {/* От какой суммы считать: доход из анкеты или фактическая отметка зарплаты. */}
        <div className="basis mt-4" role="group" aria-label="От какой суммы считать бюджет">
          <button
            type="button"
            className="basis-btn"
            aria-pressed={p.planBasis !== "income"}
            onClick={() => update({ planBasis: "mark" })}
          >
            От отметки зарплаты
          </button>
          <button
            type="button"
            className="basis-btn"
            aria-pressed={p.planBasis === "income"}
            onClick={() => update({ planBasis: "income" })}
          >
            От дохода в анкете
          </button>
          <span className="basis-sum">{rub(plan.basis)}</span>
        </div>
        {p.planBasis !== "income" && !plan.markMonth && (
          <p className="basis-note mt-2">
            Отметки за этот месяц пока нет — считаем от дохода в анкете. Отметить зарплату можно на главной.
          </p>
        )}

        <dl className="share-base">
          <div>
            <dt>{plan.basisSource === "mark" ? "Отмеченная зарплата" : "Доход"}</dt>
            <dd>{rub(plan.ok ? plan.basis : 0)}</dd>
          </div>
          <div>
            <dt>Обязательные расходы</dt>
            <dd>−{rub(p.mandatory)}</dd>
          </div>
          <div>
            <dt>Платежи по графику</dt>
            <dd>−{rub(p.debts.reduce((s, d) => s + Math.max(0, d.monthly), 0))}</dd>
          </div>
          <div className="share-free">
            <dt>Свободно для долей</dt>
            <dd>{rub(free)}</dd>
          </div>
        </dl>

        <ul className="space-y-3 mt-5">
          {rows.map((key) => {
            const on = key === "growth" ? p.goals.includes("grow") : weights[key] > 0 || key === "reserve";
            return (
              <li key={key} className={"card share-row" + (on ? "" : " share-row-off")}>
                <div className="share-head">
                  <label htmlFor={"share-" + key} className="share-lab">
                    {ALLOC_LABEL[key]}
                  </label>
                  <span className="share-pct" aria-hidden>
                    {pct[key]}%
                  </span>
                </div>

                <div className="share-ctl">
                  <input
                    id={"share-" + key}
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={pct[key]}
                    disabled={!on}
                    aria-describedby={"share-desc-" + key}
                    onChange={(e) => change(key, e.target.value)}
                    className="share-range"
                  />
                  <div className="share-num">
                    <input
                      className="field share-input"
                      type="number"
                      min="0"
                      max="100"
                      inputMode="numeric"
                      value={pct[key]}
                      disabled={!on}
                      aria-label={ALLOC_LABEL[key] + ", процентов"}
                      onChange={(e) => change(key, e.target.value)}
                    />
                  </div>
                </div>

                <p className="share-rub" id={"share-desc-" + key}>
                  ≈ <b>{rub(rubFromShare(free, pct[key]))}</b> в месяц
                  {key === "debt" && (
                    <strong className="share-extra"> · это и есть досрочное погашение</strong>
                  )}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="share-total" aria-live="polite">
          <span>Сумма долей</span>
          <b className={ALLOC_KEYS.reduce((s, k) => s + (k === "growth" && !p.goals.includes("grow") ? 0 : pct[k]), 0) === 100 ? "ok" : "bad"}>
            {ALLOC_KEYS.reduce((s, k) => s + (k === "growth" && !p.goals.includes("grow") ? 0 : pct[k]), 0)}%
          </b>
        </div>

        {inactive.length > 0 && (
          <p className="mt-2 text-ink/60" style={{ fontSize: "var(--fs-small)" }}>
            Не участвуют в расчёте: {inactive.join("; ")}. Их доли перераспределены между остальными.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => update({ allocation: { ...DEFAULT } })}
          >
            Вернуть 70 / 20 / 10
          </button>
          <Link href="/plan" className="btn btn-primary">
            Проверить в «Моих финансах»
          </Link>
        </div>
      </section>

      <section className="card p-5">
        <h2>Мои данные</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/path" className="btn btn-ghost">
            Изменить ответы анкеты
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              if (window.confirm("Удалить все введённые данные и начать заново?")) reset();
            }}
          >
            Удалить данные и начать заново
          </button>
        </div>
      </section>
      <p className="text-ink/50" style={{ fontSize: "var(--fs-small)" }}>
        Расчёты учебные и не являются финансовой консультацией. Номера счетов и карт приложение не запрашивает.
      </p>
    </div>
  );
}
