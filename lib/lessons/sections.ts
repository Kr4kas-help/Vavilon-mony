import { goldenLessons, mindsetLessons } from "./data";
import { financeLessons } from "./finance";
import type { Section } from "./types";

// Порядок разделов на экране обучения.
export const sections: Section[] = [
  { id: "gp", title: "Золотые правила", subtitle: "10 уроков по принципам богатства", lessons: goldenLessons },
  {
    id: "ps",
    title: "Психология денег",
    subtitle: "5 видео о мышлении, привычках и сложном проценте",
    lessons: [],
    // Раздел открывается лентой видео, а не уроками: рисуется отдельно.
    videos: true,
  },
  {
    id: "fg",
    title: "Финансовая грамотность",
    subtitle: "10 уроков с нуля: учёт, долги, резерв, крупные траты, план",
    lessons: financeLessons,
  },
  { id: "wd", title: "Мудрость богатого человека", subtitle: "7 уроков о мышлении и привычках", lessons: [], pending: "Раздел готовится: уроки скоро появятся здесь." },
  { id: "pr", title: "Практические испытания", subtitle: "7 заданий для закрепления", lessons: [], pending: "Раздел готовится: задания скоро появятся здесь." },
  { id: "ms", title: "Изменение мышления", subtitle: "7 современных уроков о вредных финансовых привычках", lessons: mindsetLessons },
];

export const lessonCount = sections.reduce((n, s) => n + s.lessons.length, 0);

export function findLesson(sectionId: string, lessonId: string) {
  const section = sections.find((s) => s.id === sectionId);
  if (!section) return null;
  const index = section.lessons.findIndex((l) => l.id === lessonId);
  return index === -1 ? null : { section, lesson: section.lessons[index], index };
}
