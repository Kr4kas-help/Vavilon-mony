"use client";

// Текущий месяц, который сам меняется при наступлении нового.
// Обычный monthKey() считается только в момент рендера, поэтому приложение,
// открытое через полночь 1-го числа, продолжало бы показывать прошлый месяц.
// Хук проверяет дату при возврате в приложение, при фокусе окна и раз в минуту.

import { useEffect, useState } from "react";
import { monthKey } from "./month";

export function useMonth(): string {
  const [month, setMonth] = useState(monthKey);

  useEffect(() => {
    const sync = () => setMonth((prev) => {
      const now = monthKey();
      return now === prev ? prev : now;
    });

    const id = window.setInterval(sync, 60_000);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    // Телеграм-мини-апп могут «усыпить»: при возврате сразу сверяем месяц.
    window.addEventListener("pageshow", sync);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  return month;
}
