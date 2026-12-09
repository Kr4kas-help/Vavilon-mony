"use client";

import Link from "next/link";
import { useState } from "react";
import LessonArt from "@/components/LessonArt";
import VideoList from "@/components/VideoList";
import { useProfile } from "@/lib/store";
import { sections } from "@/lib/lessons/sections";
import { videos } from "@/lib/videos";
import { tap } from "@/lib/tg";
import type { Lesson, Section } from "@/lib/lessons/types";

function LessonView({ section, lesson, index, onBack }: { section: Section; lesson: Lesson; index: number; onBack: () => void }) {
  const { profile: p, update } = useProfile();
  const [choice, setChoice] = useState<number | null>(null);
  const correct = choice === lesson.answer;

  // Верный ответ засчитываем один раз и сохраняем в профиль: прогресс не сбросится.
  const pick = (i: number) => {
    setChoice(i);
    if (i !== lesson.answer) return;
    if ((p.lessonsDone ?? []).some((x) => x.id === lesson.id)) return;
    update({ lessonsDone: [...(p.lessonsDone ?? []), { id: lesson.id, at: Date.now() }] });
  };

  return (
    <div className="space-y-6">
      <button type="button" className="btn btn-ghost" onClick={onBack}>
        ← Все разделы
      </button>
      <div className="card overflow-hidden">
        <LessonArt lesson={lesson} eager rounded={false} />
        <div className="p-6">
          <p className="text-ink/60">
            {section.title} · Урок {index + 1} из {section.lessons.length}
          </p>
          <h1 className="mt-2">{lesson.title}</h1>

          <div className="mt-5 rounded-xl border border-[rgba(217,164,65,0.35)] bg-white/5 p-4">
            <p className="font-semibold text-[#EDB468]">Правило урока</p>
            <p className="mt-2 text-lg">{lesson.rule}</p>
          </div>

          <h2 className="mt-7">{lesson.hero}</h2>
          <p className="prose-line mt-2">{lesson.story}</p>

          <div className="mt-6 rounded-xl bg-white/5 p-4">
            <h2>Почему это важно</h2>
            <p className="prose-line mt-2">{lesson.why}</p>
          </div>

          <h2 className="mt-7">Как применить</h2>
          <ol className="prose-line mt-2 list-decimal space-y-2 pl-6">
            {lesson.steps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>

          <h2 className="mt-7">Чего избегать</h2>
          <ul className="prose-line mt-2 list-disc space-y-2 pl-6">
            {lesson.mistakes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>

          <h2 className="mt-7">Ситуация из жизни</h2>
          <div className="mt-3 rounded-xl border border-[rgba(217,164,65,0.28)] bg-white/5 p-4">
            <p className="flex items-center gap-2 font-medium text-[#EDB468]">
              <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#D9A441]" />
              {lesson.situation.who}
            </p>
            <div className="mt-3 space-y-2">
              {lesson.situation.context.map((p) => (
                <p key={p} className="prose-line text-ink/85">
                  {p}
                </p>
              ))}
            </div>
            <p className="mt-3 font-medium">{lesson.situation.question}</p>
          </div>
          <div className="mt-4 space-y-3">
            {lesson.options.map((o, i) => (
              <button
                key={o}
                type="button"
                className="choice w-full text-left"
                data-on={choice === i}
                aria-pressed={choice === i}
                onClick={() => pick(i)}
              >
                <span
                  aria-hidden
                  className="mt-1 inline-block h-5 w-5 shrink-0 rounded-full border-2 border-spruce"
                  style={{ background: choice === i ? "#D9A441" : "transparent" }}
                />
                <span>{o}</span>
              </button>
            ))}
          </div>

          {choice !== null && (
            <div className={"mt-5 rounded-xl p-4 " + (correct ? "bg-emerald-500/15" : "bg-rose-500/15")} aria-live="polite">
              <strong>{correct ? "Правильный выбор" : "Посмотрите на правило ещё раз"}</strong>
              <p className="mt-1">{lesson.explanation}</p>
              {correct && (
                <p className="mt-3">
                  <strong>Задание:</strong> {lesson.task}
                </p>
              )}
              {!correct && (
                <button type="button" className="btn btn-ghost mt-3" onClick={() => setChoice(null)}>
                  Попробовать ещё
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

export default function LearnPage() {
  const { profile: p } = useProfile();
  const [active, setActive] = useState<{ section: Section; lesson: Lesson; index: number } | null>(null);
  // Открытые разделы. По умолчанию открыт первый — остальные свёрнуты,
  // чтобы лента не растягивалась на много экранов.
  const doneIds = new Set((p.lessonsDone ?? []).map((x) => x.id));
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(sections.length ? [sections[0].id] : []));

  if (active) {
    return (
      <LessonView
        section={active.section}
        lesson={active.lesson}
        index={active.index}
        onBack={() => setActive(null)}
      />
    );
  }

  const ready = sections.filter((s) => s.lessons.length > 0).reduce((n, s) => n + s.lessons.length, 0);
  const doneCount = sections.reduce((n, s) => n + s.lessons.filter((l) => doneIds.has(l.id)).length, 0);
  const allOpen = sections.every((s) => openIds.has(s.id));

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    tap();
  };
  const toggleAll = () => {
    setOpenIds(allOpen ? new Set() : new Set(sections.map((s) => s.id)));
    tap();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1>Обучение</h1>
        <p className="prose-line mt-2 text-ink/75">
          {ready} {plural(ready, "урок", "урока", "уроков")} в открытых разделах и {videos.length} видео по психологии денег.
          {doneCount > 0 && <> Пройдено: {doneCount}.</>}
        </p>
      </div>

      <div className="learn-bar">
        <button type="button" className="learn-all" onClick={toggleAll} aria-expanded={allOpen}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={allOpen ? "learn-chev learn-chev-on" : "learn-chev"}>
            <path d="M6 9.5l6 6 6-6" />
          </svg>
          {allOpen ? "Свернуть всё" : "Развернуть всё"}
        </button>
        <span className="learn-hint">
          {openIds.size} из {sections.length} разделов открыто
        </span>
      </div>

      <div className="card learn-list">
        {sections.map((s) => {
          const open = openIds.has(s.id);
          const doneHere = s.lessons.filter((l) => doneIds.has(l.id)).length;
          const total = s.videos ? videos.length : s.lessons.length;
          const counter = s.videos ? `${total} видео` : total > 0 ? `${total} уроков` : "скоро";
          return (
            <div key={s.id} className="learn-sec">
              <h2 className="learn-h2">
                <button
                  type="button"
                  className="learn-head"
                  onClick={() => toggle(s.id)}
                  aria-expanded={open}
                  aria-controls={"sec-" + s.id}
                >
                  <span className="learn-head-main">
                    <span className="learn-title">{s.title}</span>
                    <span className="learn-sub">{s.subtitle}</span>
                  </span>
                  <span className="learn-head-side">
                    <span className="learn-count">
                      {counter}
                      {!s.videos && doneHere > 0 && <b className="learn-count-done"> · {doneHere} ✓</b>}
                    </span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={open ? "learn-chev learn-chev-on" : "learn-chev"}>
                      <path d="M6 9.5l6 6 6-6" />
                    </svg>
                  </span>
                </button>
              </h2>

              <div id={"sec-" + s.id} className="learn-body" hidden={!open}>
                {/* Лента видео: нажатие открывает плеер прямо здесь. */}
                {s.videos && <VideoList />}

                {s.lessons.length > 0 && (
                  <div className="learn-grid">
                    {s.lessons.map((l, li) => (
                      <button
                        key={l.id}
                        type="button"
                        className="choice flex-col items-stretch gap-3 p-3"
                        onClick={() => setActive({ section: s, lesson: l, index: li })}
                      >
                        <LessonArt lesson={l} variant="thumb" rounded={false} className="rounded-lg" />
                        <span className="block w-full px-1 pb-1">
                          <span className="block font-medium leading-snug">{l.title}</span>
                          <span className="mt-1 block text-ink/60" style={{ fontSize: "var(--fs-small)" }}>
                            Урок {li + 1} · {l.minutes} мин
                            {doneIds.has(l.id) ? " · пройден ✓" : " · открыть →"}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {s.lessons.length === 0 && !s.videos && s.pending && (
                  <p className="learn-pending">{s.pending}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Link href="/rules" className="btn btn-gold">
        Все золотые правила
      </Link>
    </div>
  );
}
