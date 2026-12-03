// Типы курса. Уроки — данные, а не разметка: так их можно переиспользовать
// в каталоге, на главной и в боте, и не дублировать контент в JSX.

export type SectionId = "gp" | "ps" | "fg" | "wd" | "pr" | "ms";

export type Lesson = {
  id: string;
  section: SectionId;
  title: string;
  rule: string;
  hero: string;
  story: string;
  situation: string;
  options: string[];
  answer: number;
  explanation: string;
  why: string;
  steps: string[];
  mistakes: string[];
  task: string;
  minutes: number;
};

export type Section = {
  id: SectionId;
  title: string;
  subtitle: string;
  lessons: Lesson[];
  // Раздел существует в каталоге, но уроков пока нет: показываем честно.
  pending?: string;
};
