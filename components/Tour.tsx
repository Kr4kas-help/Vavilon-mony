"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { tap } from "@/lib/tg";

// Экскурсия по интерфейсу при первом входе.
//
// Правила, по которым собран тур:
// - коротко: одна строка про значок и одна про то, что он даёт;
// - всегда видно, где мы: подсветка вокруг нужной иконки;
// - можно выйти в любой момент, крестик и кнопка «Пропустить»;
// - показывается один раз на человека, но её можно открыть снова в настройках.

type Step = {
  // Иконка, которую подсвечиваем.
  target: string;
  title: string;
  // Что делает раздел — одной строкой.
  text: string;
};

const STEPS: Step[] = [
  {
    target: "home",
    title: "Главная",
    text: "Ваш день в цифрах: этап пути, прогресс по направлениям и уроки.",
  },
  {
    target: "learn",
    title: "Обучение",
    text: "Уроки и видео: правила Вавилона, финансовая грамотность, психология денег.",
  },
  {
    target: "goals",
    title: "Цели",
    text: "Мечты с ценой и сроком. Приложение посчитает, сколько откладывать в месяц.",
  },
  {
    target: "finance",
    title: "Финансы",
    text: "Доход, расходы и долги. Отсюда считаются все суммы в приложении.",
  },
  {
    target: "settings",
    title: "Настройки",
    text: "Профиль, доли бюджета и эта экскурсия — её можно открыть снова.",
  },
  {
    target: "practice",
    title: "Практика",
    text: "Загрузите свои траты и увидите, сколько уходит на ненужное.",
  },
  {
    target: "path",
    title: "Мой путь",
    text: "Все шаги от первого урока до собранной подушки безопасности.",
  },
  {
    target: "rules",
    title: "Золотые правила",
    text: "10 принципов богатства из Вавилона — коротко, на одну страницу.",
  },
  {
    target: "menu",
    title: "Меню",
    text: "Здесь собраны все разделы. Открывайте, когда нужно что-то найти.",
  },
];

const KEY_PREFIX = "mw:tour:v1:";
// Просьба открыть быстрый старт в «Финансах» после экскурсии.
const START_KEY = "mw:start:v1";
const RECT_PAD = 6;

type Box = { top: number; left: number; width: number; height: number };

function findVisible(target: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  // На мобильном и на десктопе иконка одна и та же, но живёт в разных панелях:
  // берём ту, что реально видна на экране.
  return all.find((el) => el.getClientRects().length > 0) ?? null;
}

export default function Tour({ userId }: { userId: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  // Финальный экран: экскурсия закончилась, предлагаем ввести свои цифры.
  const [final, setFinal] = useState(false);

  const step = STEPS[i];

  const close = useCallback(() => {
    setOpen(false);
    setFinal(false);
    if (userId) {
      try {
        localStorage.setItem(KEY_PREFIX + userId, "done");
      } catch {}
    }
    tap();
  }, [userId]);

  // Первый вход: смотрим, проходил ли человек экскурсию.
  useEffect(() => {
    if (!userId) return;
    let seen = "1";
    try {
      seen = localStorage.getItem(KEY_PREFIX + userId) ?? "";
    } catch {}
    if (seen) return;
    // Даём интерфейсу отрисоваться, чтобы иконки уже были на месте.
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, [userId]);

  // Слушаем просьбу открыть тур из настроек.
  useEffect(() => {
    const start = () => {
      setI(0);
      setFinal(false);
      setOpen(true);
    };
    window.addEventListener("mw:tour:start", start);
    return () => window.removeEventListener("mw:tour:start", start);
  }, []);

  // Где сейчас нужная иконка. Пересчитываем при смене шага и размера окна.
  useLayoutEffect(() => {
    if (!open) {
      setBox(null);
      return;
    }
    const el = findVisible(step.target);
    if (!el) {
      setBox(null);
      return;
    }
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ top: r.top - RECT_PAD, left: r.left - RECT_PAD, width: r.width + RECT_PAD * 2, height: r.height + RECT_PAD * 2 });
    };
    measure();
    const t = setTimeout(measure, 260);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, i, step]);

  // Клавиатура: стрелки листают, Esc закрывает.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setI((v) => Math.min(STEPS.length - 1, v + 1));
      if (e.key === "ArrowLeft") setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  // Финальный экран: подсвечивать нечего, всё по центру.
  if (final) {
    return (
      <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-final-h">
        <div className="tour-veil tour-veil-full" aria-hidden onClick={close} />
        <div className="tour-card tour-final">
          <div className="tour-top">
            <span className="tour-step">Экскурсия закончена</span>
            <button type="button" className="tour-x" onClick={close} aria-label="Закрыть">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <h2 id="tour-final-h" className="tour-title">
            Теперь попробуйте на своих деньгах
          </h2>
          <p className="tour-text">
            Введите доход, обязательные расходы и мечту — приложение сразу покажет, сколько у вас свободно, как
            это делить и когда исполнится задуманное. Это займёт полминуты.
          </p>
          <div className="tour-btns">
            <button type="button" className="tour-skip" onClick={close}>
              Позже
            </button>
            <button
              type="button"
              className="tour-next"
              onClick={() => {
                tap();
                // Просим «Финансы» открыть форму быстрого старта.
                try {
                  sessionStorage.setItem(START_KEY, "1");
                } catch {}
                close();
                router.push("/plan");
              }}
            >
              Ввести мои цифры
            </button>
          </div>
        </div>
      </div>
    );
  }

  const last = i === STEPS.length - 1;
  // Карточка встаёт над иконкой, если та внизу экрана, и под ней, если вверху.
  const nearBottom = box ? box.top > window.innerHeight * 0.6 : false;
  // Карточка держится по центру по горизонтали, а по вертикали — рядом с иконкой.
  const center = { left: "50%", transform: "translateX(-50%)" } as const;
  const cardStyle = box
    ? nearBottom
      ? { ...center, bottom: Math.max(12, window.innerHeight - box.top + 14) }
      : { ...center, top: Math.max(12, Math.min(window.innerHeight - 230, box.top + box.height + 14)) }
    : {};

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Затемнение с «дыркой» вокруг иконки: видно, о чём речь. */}
      <div
        className={"tour-veil" + (box ? "" : " tour-veil-full")}
        aria-hidden
        onClick={close}
      />
      {box && (
        <div
          className="tour-ring"
          aria-hidden
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      )}

      <div className={"tour-card" + (box ? " tour-card-fixed" : "")} style={cardStyle}>
        <div className="tour-top">
          <span className="tour-step">
            Шаг {i + 1} из {STEPS.length}
          </span>
          <button type="button" className="tour-x" onClick={close} aria-label="Закрыть экскурсию">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <h2 id="tour-title" className="tour-title">
          {step.title}
        </h2>
        <p className="tour-text">{step.text}</p>

        {/* На шаге про финансы можно не досматривать: сразу к своим цифрам. */}
        {step.target === "finance" && (
          <button
            type="button"
            className="tour-jump"
            onClick={() => {
              tap();
              try {
                sessionStorage.setItem(START_KEY, "1");
              } catch {}
              close();
              router.push("/plan");
            }}
          >
            Ввести свои цифры сейчас →
          </button>
        )}

        {/* Точки: видно, сколько ещё осталось. */}
        <div className="tour-dots" aria-hidden>
          {STEPS.map((s, k) => (
            <span key={s.target} className={"tour-dot" + (k === i ? " tour-dot-on" : "")} />
          ))}
        </div>

        <div className="tour-btns">
          <button type="button" className="tour-skip" onClick={close}>
            Пропустить
          </button>
          <div className="tour-nav">
            {i > 0 && (
              <button type="button" className="tour-back" onClick={() => setI((v) => v - 1)}>
                Назад
              </button>
            )}
            <button
              type="button"
              className="tour-next"
              onClick={() => {
                tap();
                if (last) setFinal(true);
                else setI((v) => v + 1);
              }}
            >
              Дальше
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
