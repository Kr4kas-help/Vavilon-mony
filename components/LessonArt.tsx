"use client";

import { useState } from "react";
import { artMeta, artSrc, artThumb } from "@/lib/lessons/art";
import type { Lesson } from "@/lib/lessons/types";

// Временный рисунок вместо готовой иллюстрации: градиент + знак урока.
// Нужен, чтобы урок не оставался без визуала, пока картинка не сгенерирована.
function Fallback({ lesson, alt }: { lesson: Lesson; alt: string }) {
  let h = 0;
  for (const c of lesson.id + lesson.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = h % 360;
  const b = (a + 48) % 360;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop stop-color="hsl(' + a + ',42%,17%)"/><stop offset="1" stop-color="hsl(' + b + ',52%,30%)"/>' +
    "</linearGradient></defs>" +
    '<rect width="1600" height="900" fill="url(#g)"/>' +
    '<circle cx="1290" cy="190" r="150" fill="rgba(255,216,138,0.16)"/>' +
    '<circle cx="1830" cy="800" r="330" fill="rgba(15,20,26,0.35)"/>' +
    '<path d="M0 700 Q400 560 800 690 T1600 640 V900 H0 Z" fill="rgba(18,13,8,0.55)"/>' +
    '<g stroke="rgba(240,197,122,0.7)" stroke-width="6" fill="none" stroke-linecap="round">' +
    '<path d="M640 640 V420 H960 V640 M680 640 V470 H920 V640 M720 640 V520 H880 V640"/>' +
    '<path d="M610 640 H990"/>' +
    "</g>" +
    '<circle cx="800" cy="340" r="46" fill="rgba(240,197,122,0.85)"/>' +
    "</svg>";
  return (
    <img
      src={"data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg)}
      alt={alt}
      className="h-full w-full object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

type Props = {
  lesson: Lesson;
  // hero — баннер урока на всю ширину, thumb — превью в каталоге,
  // fill — картинка без своей рамки, растягивается по родителю (главная).
  variant?: "hero" | "thumb" | "fill";
  eager?: boolean;
  // Скругление и обрезка по краям. Выключаем внутри карточки, где
  // картинка должна примыкать к её границам.
  rounded?: boolean;
  className?: string;
};

// Баннер урока или превью в каталоге. Если файла картинки ещё нет,
// браузер тихо переключится на Fallback — экран не сломается.
//
// Размер задаётся обёрткой и не пересекается с className: у баннера —
// вся ширина и пропорция 16:9, у превью — фиксированная высота.
// Раньше превью получало одновременно w-full и w-28; w-full перебивал
// ширину, картинка распирала строку, и текст уезжал за край карточки.
export default function LessonArt({
  lesson,
  variant = "hero",
  eager = false,
  rounded = true,
  className = "",
}: Props) {
  const [broken, setBroken] = useState(false);
  const meta = artMeta(lesson);
  const alt = variant === "thumb" ? lesson.title : meta.alt;

  const sizing = variant === "hero" ? "aspect-[16/9] w-full" : variant === "thumb" ? "h-36 w-full shrink-0" : "h-full w-full";
  const frame = rounded && variant !== "fill" ? "overflow-hidden rounded-xl bg-[rgba(255,226,160,0.06)]" : "bg-[rgba(255,226,160,0.06)]";

  return (
    <div className={[frame, sizing, className].filter(Boolean).join(" ")}>
      {broken ? (
        <Fallback lesson={lesson} alt={alt} />
      ) : (
        <img
          src={variant === "thumb" ? artThumb(lesson) : artSrc(lesson)}
          alt={alt}
          className="h-full w-full object-cover"
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setBroken(true)}
        />
      )}
    </div>
  );
}
