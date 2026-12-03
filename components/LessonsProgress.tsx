"use client";

// Прогресс по курсу на главной: сколько уроков пройдено из всех и что дальше.
// Список пройденных хранится в профиле (lessonsDone), поэтому не теряется.

import Link from "next/link";
import { useProfile } from "@/lib/store";
import { allLessons } from "@/lib/lessons/data";
import { findLesson } from "@/lib/lessons/sections";

export default function LessonsProgress() {
  const { profile: p, ready } = useProfile();
  if (!ready) return null;

  const doneIds = new Set((p.lessonsDone ?? []).map((l) => l.id));
  const total = allLessons.length;
  const done = allLessons.filter((l) => doneIds.has(l.id));
  const pct = total > 0 ? Math.round((done.length / total) * 100) : 0;
  // Следующий урок — первый непройденный по порядку курса.
  const next = allLessons.find((l) => !doneIds.has(l.id)) ?? null;
  const nextRef = next ? findLesson(next.section, next.id) : null;
  // Последние пройденные: свежие сверху.
  const recent = [...(p.lessonsDone ?? [])]
    .sort((a, b) => b.at - a.at)
    .map((d) => allLessons.find((l) => l.id === d.id))
    .filter((l): l is NonNullable<typeof l> => !!l)
    .slice(0, 3);

  return (
    <section className="card lessons-tile" aria-labelledby="lessons-h">
      <div className="lessons-head">
        <h3 id="lessons-h">Моё обучение</h3>
        <span className="lessons-count">
          {done.length} из {total}
        </span>
      </div>

      <div
        className="lessons-trk"
        role="progressbar"
        aria-label="Пройдено уроков"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done.length}
        aria-valuetext={`${done.length} из ${total} уроков`}
      >
        <i style={{ width: pct + "%" }} />
      </div>

      {recent.length > 0 ? (
        <ul className="lessons-done">
          {recent.map((l) => (
            <li key={l.id}>
              <span className="lessons-tick" aria-hidden>
                ✓
              </span>
              <span className="lessons-t">{l.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lessons-empty">Первый урок займёт {allLessons[0]?.minutes ?? 7} минут — начните с него.</p>
      )}

      <div className="lessons-foot">
        {next && nextRef ? (
          <Link href="/learn" className="lessons-next">
            <span className="lessons-next-lab">{done.length > 0 ? "Продолжить" : "Начать"}</span>
            <span className="lessons-next-t">{next.title}</span>
            <span className="lessons-next-m">{next.minutes} мин →</span>
          </Link>
        ) : (
          <p className="lessons-all">Курс пройден целиком. Можно вернуться и перечитать любой урок.</p>
        )}
        <Link href="/learn" className="lessons-link">
          Все уроки
        </Link>
      </div>
    </section>
  );
}
