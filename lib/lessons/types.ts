// Типы курса. Уроки — данные, а не разметка: так их можно переиспользовать
// в каталоге, на главной и в боте, и не дублировать контент в JSX.

export type SectionId = "gp" | "ps" | "fg" | "wd" | "pr" | "ms";

// Ситуация из жизни: чтобы человек примерил правило на себя, а не решал задачу
// про абстрактного героя. Кто он, что у него с деньгами и в чём выбор.
export type Situation = {
  // Короткая карточка героя: «Марина, 29 лет, медсестра в поликлинике».
  who: string;
  // Абзацы: доход, расходы, что случилось в этот момент. Конкретные цифры.
  // Массив только для чтения: данные уроков объявлены через `as const`.
  context: readonly string[];
  // Вопрос, на который человек отвечает вариантами ниже.
  question: string;
};

export type Lesson = {
  id: string;
  section: SectionId;
  title: string;
  rule: string;
  hero: string;
  story: string;
  situation: Situation;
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
  // Раздел с видео: уроков нет, вместо них лента роликов.
  videos?: boolean;
};
