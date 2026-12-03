// Раздел «Психология денег»: подборка видео с YouTube.
// Обложка лежит локально в /public/video/<id>.jpg, чтобы лента открывалась
// мгновенно и не зависела от загрузки картинок с YouTube.

export type VideoItem = {
  // ID видео на YouTube — он же имя файла обложки.
  id: string;
  title: string;
  // Короткое описание: о чём видео, чтобы человек выбирал осознанно.
  about: string;
  // Автор канала — указываем честно, чьё это видео.
  author: string;
  // Обложка: локальная копия или постер в стиле приложения.
  cover: string;
  // true — это наша обложка-постер, а не кадр с YouTube.
  ownCover?: boolean;
};

export const videos: VideoItem[] = [
  {
    id: "i6tlsKQH4zs",
    title: "Как думают миллионеры",
    about: "22 различия в мышлении богатых и всех остальных.",
    author: "Михаил Тимочко",
    cover: "/video/i6tlsKQH4zs.jpg",
    ownCover: true,
  },
  {
    id: "jPIb_5RaejQ",
    title: "Привычки миллионеров",
    about: "22 привычки, которые меняют доход и отношение к деньгам.",
    author: "Михаил Тимочко",
    cover: "/video/jPIb_5RaejQ.jpg",
  },
  {
    id: "QThz1B8SHmc",
    title: "Как управлять своими деньгами",
    about: "Простое распределение дохода, как это делают богатые.",
    author: "Mark Tilbury",
    cover: "/video/QThz1B8SHmc.jpg",
  },
  {
    id: "pcWp2vAC5N4",
    title: "Психология обогащения",
    about: "What actually drives wealth: мышление, а не удача.",
    author: "Iman Gadzhi",
    cover: "/video/pcWp2vAC5N4.jpg",
  },
  {
    id: "Tjjf9K8C-s0",
    title: "Магия сложного процента",
    about: "Почему время важнее суммы — правило, которое меняет всё.",
    author: "Дмитрий Кокорев",
    cover: "/video/Tjjf9K8C-s0.jpg",
    ownCover: true,
  },
];

// Плеер: тот же ID, встраивание без лишних параметров.
export const embedUrl = (id: string) => `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
