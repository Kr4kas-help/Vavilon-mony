"use client";

import { PRIVACY_LABEL, PRIVACY_URL, TERMS_LABEL, TERMS_URL } from "@/lib/legal";

// Подвал сайта: документы и важная оговорка. Есть и на телефоне, и на компьютере,
// поэтому человек всегда может открыть политику и соглашение.
export default function SiteFoot() {
  return (
    <footer className="sitefoot" aria-label="Документы и информация">
      <p className="sitefoot-note">
        Money Wise — инструмент для личного учёта. Расчёты учебные: доходность накоплений условно принята за 8%
        годовых. Это не финансовая консультация.
      </p>
      <nav className="sitefoot-links" aria-label="Правовая информация">
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
          {PRIVACY_LABEL}
        </a>
        <span aria-hidden>·</span>
        <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">
          {TERMS_LABEL}
        </a>
      </nav>
      <p className="sitefoot-more">
        То же самое есть в Telegram-боте: там документы закреплены кнопками под сообщением.
      </p>
    </footer>
  );
}
