"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useProfile } from "@/lib/store";
import { buildBudget, monthKey, monthLabel, monthsLeft, type Track } from "@/lib/budget";
import { useMonth } from "@/lib/use-month";
import { rub } from "@/lib/types";
import { historyRows, makeSnapshot, putSnapshot } from "@/lib/history";
import { tap } from "@/lib/tg";

const ico = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function TrackIcon({ kind }: { kind: Track["kind"] }) {
  const p = { width: 26, height: 26, viewBox: "0 0 24 24", ...ico } as const;
  if (kind === "debts")
    return (
      <svg {...p}>
        <path d="M3 20.5h18M5.5 20.5v-5h3v5M10.5 20.5V9.5h3v11M15.5 20.5V4.5h3v16" />
        <path d="M4 6.5l5-3 4 2.5 6-4" strokeDasharray="3 2.4" />
      </svg>
    );
  if (kind === "reserve")
    return (
      <svg {...p}>
        <path d="M12 3.2l7 2.7v5.3c0 4.5-2.9 7.4-7 9.4-4.1-2-7-4.9-7-9.4V5.9l7-2.7z" />
        <path d="M8.9 12.1l2.2 2.2 4-4.2" />
      </svg>
    );
  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="8.6" />
      <circle cx="12" cy="12" r="4.6" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" />
      <path d="M14 10l6.4-6.4M17.6 3.6h2.8v2.8" />
    </svg>
  );
}

function TrackBar({ t, idle }: { t: Track; idle: boolean }) {
  const left = monthsLeft(t);
  const state = t.status === "behind" ? " (идёт с отставанием: отметка зарплаты меньше плана)" : "";
  // Пустое направление не показывает проценты: 0% или 100% без данных только путают.
  const empty = idle || t.target <= 0.5;
  return (
    <li className={"btr" + (empty ? " btr-idle" : "")}>
      <div className="btr-head">
        <span className="btr-ico" aria-hidden>
          <TrackIcon kind={t.kind} />
        </span>
        <span className="btr-title">{t.title}</span>
        {!empty && <span className="btr-share" title="Доля из настроек">{t.share}% на направление</span>}
        {!empty && <span className="btr-pct">{t.pct}%</span>}
      </div>

      {!empty && (
        <div
          className="btr-trk"
          role="progressbar"
          aria-label={t.title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={t.pct}
          aria-valuetext={`${t.pct}%, накоплено ${rub(t.current)} из ${rub(t.target)}${state}`}
        >
          <i style={{ width: t.pct + "%" }} data-kind={t.kind} />
        </div>
      )}

      {!empty && (
        <div className="btr-nums">
          <span>
            <b>{rub(t.current)}</b> из {t.target > 0 ? rub(t.target) : "—"}
          </span>
          <span className="btr-month">
            {t.monthly > 0 ? `+${rub(t.monthly)} в месяц` : "нет взноса"}
            {left ? ` · ${left}` : ""}
          </span>
        </div>
      )}

      <p className="btr-note">{t.note}</p>
      {t.kind === "debts" && t.extra > 0 && (
        <p className="btr-extra">
          Досрочное погашение: <b>{rub(t.extra)}</b> сверх графика
        </p>
      )}
    </li>
  );
}

export default function BudgetWidget() {
  const { profile: p, update, ready } = useProfile();
  // Месяц сам переключается при наступлении нового, даже если приложение было открыто.
  const cur = useMonth();
  const b = useMemo(() => buildBudget(p, cur), [p, cur]);
  const [edit, setEdit] = useState(false);
  const [month, setMonth] = useState(cur);
  const [amount, setAmount] = useState("");
  const [open, setOpen] = useState(true);
  if (!ready) return null;

  const pastRows = historyRows(p, cur);
  const saved = b.mark && b.mark.month === month ? b.mark : null;
  const value = saved ? saved.amount : "";
  const startEdit = () => {
    setMonth(b.currentMonth);
    setAmount(b.mark ? String(b.mark.amount) : b.income > 0 ? String(Math.round(b.income)) : "");
    setEdit(true);
    tap();
  };
  const save = () => {
    const n = Math.max(0, Math.round(Number(amount.replace(/[^\d.,]/g, "").replace(",", ".")) || 0));
    if (!n) return;
    const next = [{ id: Math.random().toString(36).slice(2, 10), month, amount: n, at: Date.now() }, ...(p.salaryMarks ?? []).filter((m) => m.month !== month)].slice(0, 24);
    // Снимок месяца фиксирует то, что человек видит сейчас: дальше эти цифры
    // не изменятся, даже если он поменяет доли или расходы.
    const withMark = { ...p, salaryMarks: next };
    const history = month === b.currentMonth ? putSnapshot(p.history ?? [], makeSnapshot(withMark, month)) : p.history ?? [];
    update({ salaryMarks: next, history });
    setEdit(false);
    setAmount("");
    tap();
  };

  return (
    <section className="card budget" aria-labelledby="budget-h">
      <div className="budget-head">
        <h2 id="budget-h">Прогресс по направлениям</h2>
        <span className="budget-month">
          {monthLabel(b.currentMonth)}
          {b.basisSource === "mark" && <b className="budget-fact"> по факту</b>}
        </span>
      </div>

      {/* От какой суммы считать план. Выбор один для главной и «Моих финансов». */}
      <div className="basis" role="group" aria-label="От какой суммы считать план">
        <button
          type="button"
          className="basis-btn"
          aria-pressed={p.planBasis !== "income"}
          onClick={() => {
            update({ planBasis: "mark" });
            tap();
          }}
        >
          От отметки зарплаты
        </button>
        <button
          type="button"
          className="basis-btn"
          aria-pressed={p.planBasis === "income"}
          onClick={() => {
            update({ planBasis: "income" });
            tap();
          }}
        >
          От дохода в анкете
        </button>
        <span className="basis-sum" aria-live="polite">
          {rub(b.basis)}
        </span>
      </div>

      {p.planBasis !== "income" && !b.mark && b.income > 0 && (
        <p className="basis-note">
          Отметки за {monthLabel(b.currentMonth)} пока нет — считаем от дохода в анкете {rub(b.income)}.
        </p>
      )}

      {b.tip && (
        <p className={"budget-tip" + (!b.ok ? " budget-tip-warn" : "")}>
          {b.tip}
          {!b.ok && b.free <= 0 && b.income > 0 && (
            <>
              {" "}
              <Link href="/settings" className="budget-tip-link">
                Пересмотреть обязательные расходы
              </Link>
            </>
          )}
        </p>
      )}

      <ul className="btrs">
        {b.tracks.map((t) => (
          <TrackBar key={t.kind} t={t} idle={!b.ok || b.free <= 0} />
        ))}
      </ul>

      <div className={"salary" + (!b.mark && b.income > 0 ? " salary-new" : "")}>
        <p className="salary-lab">
          Зарплата за месяц
          {!b.mark && b.income > 0 && <span className="salary-new-tag">нужно отметить</span>}
        </p>
        {!b.mark && b.income > 0 && !edit && (
          <p className="salary-call">
            Наступил {monthLabel(b.currentMonth).toLowerCase()} — отметьте зарплату, и все суммы пересчитаются.
          </p>
        )}
        {edit ? (
          <div className="salary-form">
            <label className="salary-f">
              <span>Месяц</span>
              <input
                className="salary-input"
                type="month"
                value={month}
                max={b.currentMonth}
                onChange={(e) => setMonth(e.target.value || b.currentMonth)}
              />
            </label>
            <label className="salary-f">
              <span>Сумма, ₽</span>
              <input
                className="salary-input"
                type="number"
                inputMode="numeric"
                min="0"
                step="100"
                placeholder={b.income > 0 ? String(Math.round(b.income)) : "65000"}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <div className="salary-btns">
              <button type="button" className="salary-save" onClick={save} disabled={!amount}>
                Отметить
              </button>
              <button type="button" className="salary-cancel" onClick={() => setEdit(false)}>
                Отмена
              </button>
            </div>
          </div>
        ) : (
          <div className="salary-marks" role="list">
            <button
              type="button"
              className={"salary-chip salary-add" + (b.mark ? " salary-chip-on" : "")}
              onClick={startEdit}
              aria-label={b.mark ? `Изменить отметку за ${monthLabel(b.mark.month)}` : "Отметить зарплату за этот месяц"}
            >
              <span className="salary-chip-m">{b.mark ? monthLabel(b.mark.month) : monthLabel(b.currentMonth)}</span>
              <span className="salary-chip-s">{b.mark ? rub(b.mark.amount) : "Отметить зарплату"}</span>
              <span className="salary-chip-i" aria-hidden>
                {b.mark ? "изм." : "+"}
              </span>

            </button>
            {(p.salaryMarks ?? [])
              .filter((m) => m.month !== b.currentMonth)
              .slice(0, 3)
              .map((m) => (
                <span key={m.id} className="salary-chip salary-chip-old" role="listitem">
                  <span className="salary-chip-m">{monthLabel(m.month)}</span>
                  <span className="salary-chip-s">{rub(m.amount)}</span>
                </span>
              ))}
          </div>
        )}

        {/* Что уже отложено в прошлые месяцы. Эти цифры не меняются. */}
        {pastRows.length > 0 && (
          <div className="history">
            <p className="history-h">Сохранено за прошлые месяцы</p>
            <ul className="history-list">
              {pastRows.map((h) => (
                <li key={h.month} className="history-row">
                  <span className="history-m">{monthLabel(h.month)}</span>
                  <span className="history-sums">
                    <span>
                      подушка <b>{rub(h.savedReserve)}</b>
                    </span>
                    {h.savedWishes > 0 && (
                      <span>
                        цели <b>{rub(h.savedWishes)}</b>
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="budget-plan">
        <button type="button" className="budget-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>План бюджета на месяц</span>
          <span className="budget-sum">{rub(b.basis)}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" {...ico} className={open ? "budget-chev budget-chev-on" : "budget-chev"}>
            <path d="M6 9.5l6 6 6-6" />
          </svg>
        </button>

        {open &&
          (b.lines.length > 0 ? (
            <>
              <ul className="budget-lines">
                {b.lines.map((l) => (
                  <li key={l.key} className="budget-line">
                    <span className="budget-dot" data-key={l.key} aria-hidden />
                    <span className="budget-lab">{l.label}</span>
                    <span className="budget-rub">{rub(l.rub)}</span>
                    <span className="budget-pc">{Math.round(l.pct)}%</span>
                  </li>
                ))}
              </ul>
              <div className="budget-stripe" role="img" aria-label="Как распределяется зарплата">
                {b.lines.map((l) => (
                  <i key={l.key} data-key={l.key} style={{ width: l.pct + "%" }} />
                ))}
              </div>
              <p className="budget-foot">
                Свободно после обязательных расходов и платежей по графику: <b>{rub(b.free)}</b>.{" "}
                {b.debtExtra > 0 && <>Из них {rub(b.debtExtra)} идёт на досрочное погашение долгов. </>}
                <Link href="/plan" className="budget-link">
                  Подробный план
                </Link>
              </p>
            </>
          ) : (
            <p className="budget-foot">Заполните доход и расходы, и здесь появится роспись по статьям.</p>
          ))}
      </div>
    </section>
  );
}
