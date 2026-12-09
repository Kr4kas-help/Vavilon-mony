"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/store";
import { TG_BOT_USERNAME, TG_WIDGET_SRC } from "@/lib/site";

// Кнопка «Войти через Telegram» на сайте (официальный виджет Telegram).
// Внутри Telegram виджет не показываем — там вход уже сделан по initData.
export default function TelegramLogin({ onError }: { onError: (msg: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const a = useAuth();
  const [busy, setBusy] = useState(false);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    const w = window as unknown as { __mwTgAuth?: (d: Record<string, unknown>) => void };
    w.__mwTgAuth = async (d) => {
      setBusy(true);
      const err = await a.signInTelegramWidget(d);
      if (err) {
        onErrorRef.current(err);
        setBusy(false);
      }
      // При успехе приложение переходит внутрь — компонент размонтируется сам.
    };
    const s = document.createElement("script");
    s.src = TG_WIDGET_SRC;
    s.async = true;
    s.setAttribute("data-telegram-login", TG_BOT_USERNAME);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-radius", "12");
    s.setAttribute("data-onauth", "__mwTgAuth(user)");
    s.setAttribute("data-request-access", "write");
    const box = ref.current;
    box?.appendChild(s);
    return () => {
      delete w.__mwTgAuth;
      if (box) box.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="tg-login" ref={ref} aria-busy={busy} aria-label="Войти через Telegram" />
  );
}
