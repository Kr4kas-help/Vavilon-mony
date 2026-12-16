"use client";

// Публичный продажник Money Wise (/sale).
// Путь до покупки для модерации: что продаём → сколько стоит → кнопка «Купить» → что будет после нажатия.
// Платёжная система ещё подключается, поэтому на кнопке оплаты — заглушка:
// человек видит, что оплата пока недоступна, и кому написать.

import { useState } from "react";
import { ZigLine } from "./Art";
import { PRIVACY_LABEL, PRIVACY_URL, TERMS_LABEL, TERMS_URL } from "@/lib/legal";
import { TG_BOT_USERNAME } from "@/lib/site";
import { tap } from "@/lib/tg";

const PRICE = "299 ₽";

const GETS = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 20.5v-5.5h3.2v5.5M10.4 20.5V10h3.2v12.5M16.8 20.5V5h3.2v15.5M3 20.5h18" />
      </svg>
    ),
    title: "План бюджета из ваших цифр",
    text: "Сколько отдавать, сколько откладывать и что обязательно — с учётом дохода, расходов и долгов. Отметите зарплату — всё пересчитается само.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <ellipse cx="12" cy="6.5" rx="6.5" ry="2.6" />
        <path d="M5.5 6.5v11.4M18.5 6.5v11.4M5.5 12v.4M18.5 12v.4" />
        <path d="M5.5 12.5c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6" />
      </svg>
    ),
    title: "Погашение долгов по плану",
    text: "График по кредитам и досрочное погашение: приложение показывает, сколько останется и когда закончится последний платёж.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3l7.2 2.8v5.6c0 4.6-3 7.6-7.2 9.6-4.2-2-7.2-5-7.2-9.6V5.8L12 3z" />
        <path d="M8.8 12l2.3 2.3 4.2-4.4" />
      </svg>
    ),
    title: "Подушка безопасности и цели",
    text: "Сначала подушка на случай потери работы или болезни, потом — мечты: приложение считает, когда они исполнятся.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 3.5l14 8.5-14 8.5v-17z" />
      </svg>
    ),
    title: "27 уроков и 7 золотых правил",
    text: "Финансовая грамотность с нуля и вечные принципы из книги о Вавилоне — короткие уроки с проверкой себя и вашей живой ситуацией.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3.5" y="4.5" width="17" height="16" rx="2.2" />
        <path d="M3.5 9.5h17M8 2.5v4M16 2.5v4" />
      </svg>
    ),
    title: "Практика: куда уходят деньги",
    text: "Запишите траты за пару минут или вставьте выписку из банка — приложение покажет, сколько ушло на лишнее.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 8a4.5 4.5 0 104.5 4.5M12 3v2M4.2 4.2l1.4 1.4M18.4 5.6l1.4-1.4" />
        <circle cx="12" cy="12.5" r="9" />
      </svg>
    ),
    title: "5 видео о психологии денег",
    text: "Почему деньги заканчиваются там, где должны остаться, и что с этим делать: привычки, мотивация и сложный процент.",
  },
];

const TARIFF = [
  "Мини-приложение Money Wise в Telegram и на сайте",
  "Личный план бюджета и роспись по статьям на каждый месяц",
  "Контроль долгов: график, досрочное погашение, % закрытия",
  "Подушка безопасности и цели с расчётом срока",
  "27 уроков по финансам + 7 золотых правил + 5 видео",
  "Всё сохраняется в вашем аккаунте — доступ с любого устройства",
];

const STEPS = [
  { n: "1", title: "Оплата на сайте", text: `Нажимаете «Купить за ${PRICE}» и оплачиваете удобным способом.` },
  { n: "2", title: "Ссылка на бота", text: "Сразу после оплаты на сайте появляется кнопка «Открыть бота в Telegram»." },
  { n: "3", title: "Нажмите Start", text: "Бот сохранит только ваш Telegram ID и заведёт учётную запись на сервере. Откроется приложение с вашим планом." },
];

const FAQ = [
  {
    q: "Что я покупаю на самом деле?",
    a: "Полный доступ к Money Wise: мини-приложение в Telegram и на этом сайте. Разовая оплата — без подписки и скрытых платежей.",
  },
  {
    q: "Как я получу доступ после оплаты?",
    a: "Сразу после оплаты сайт покажет кнопку «Открыть бота в Telegram». Вы переходите к боту, нажимаете Start (или «Открыть Money Wise») — сервис сохраняет только ваш Telegram ID и создаёт учётную запись автоматически. Никакой отдельной регистрации и пароля не нужно.",
  },
  {
    q: "Нужен ли мне Telegram?",
    a: "Да: доступ к полной версии — через бота. Start в боте — и учётная запись создаётся по вашему Telegram ID автоматически. Тот же аккаунт с теми же данными открывается и на этом сайте.",
  },
  {
    q: "Это финансовая консультация?",
    a: "Нет. Расчёты учебные: Money Wise учит наводить порядок в деньгах и показывает план, но решения остаются за вами. Серьёзные вложения обсуждайте с живым специалистом.",
  },
];

export default function SalePage() {
  const [stubOpen, setStubOpen] = useState(false);
  const buy = () => {
    setStubOpen(true);
    tap();
  };

  return (
    <div className="sale">
      {/* Верхняя полоса */}
      <header className="sale-top">
        <a href="/sale" className="sale-brand" aria-label="Money Wise — продажник">
          <ZigLine className="sale-brand-mark" />
          <span>Money Wise</span>
        </a>
        <a href="/" className="sale-login">
          Войти в аккаунт
        </a>
      </header>

      <main>
        {/* Экран: офер и первый экран */}
        <section className="sale-hero" aria-labelledby="sale-h">
          <div className="sale-hero-text">
            <p className="sale-kicker">Money Wise · полный доступ</p>
            <h1 id="sale-h" className="sale-title">
              Из долгов — к мечте.
              <br />
              <span>299&nbsp;₽, один раз.</span>
            </h1>
            <p className="sale-sub">
              Приложение, которое разбирает ваши деньги по полочкам: считает план бюджета, закрывает долги,
              собирает подушку и помогает исполнить мечту — шаг за шагом, простым языком.
            </p>
            <div className="sale-hero-cta">
              <a href="#tariff" className="btn btn-primary sale-cta">
                Купить за {PRICE}
              </a>
              <p className="sale-hero-note">Разовая оплата · без подписки · обновления бесплатно</p>
            </div>
          </div>
          <div className="sale-hero-art" role="img" aria-label="Зиккуратный город в золотых тонах — образ пути из глины к золоту" />
        </section>

        {/* Что внутри */}
        <section className="sale-section" aria-labelledby="sale-inside">
          <p className="sale-kicker sale-kicker-center">Что внутри</p>
          <h2 id="sale-inside" className="sale-h2">
            Всё, что нужно, чтобы навести порядок в деньгах
          </h2>
          <ul className="sale-grid">
            {GETS.map((g) => (
              <li key={g.title} className="sale-item">
                <span className="sale-item-ico" aria-hidden>
                  {g.icon}
                </span>
                <h3>{g.title}</h3>
                <p>{g.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Как получить доступ */}
        <section className="sale-section" aria-labelledby="sale-steps">
          <p className="sale-kicker sale-kicker-center">Как это работает</p>
          <h2 id="sale-steps" className="sale-h2">
            От оплаты до первого плана — три шага
          </h2>
          <ol className="sale-steps">
            {STEPS.map((s) => (
              <li key={s.n} className="sale-step">
                <span className="sale-step-n" aria-hidden>
                  {s.n}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Тариф — ключевой блок модерации */}
        <section className="sale-section" id="tariff" aria-labelledby="sale-tariff">
          <p className="sale-kicker sale-kicker-center">Тариф</p>
          <div className="sale-tariff">
            <div className="sale-tariff-head">
              <h2 id="sale-tariff">Money Wise — полный доступ</h2>
              <p className="sale-tariff-price">
                {PRICE} <span>разово</span>
              </p>
            </div>
            <ul className="sale-tariff-list">
              {TARIFF.map((t) => (
                <li key={t}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-primary sale-buy" onClick={buy}>
              Купить за {PRICE}
            </button>
            <p className="sale-tariff-note">
              После оплаты вы получите ссылку на бота @{TG_BOT_USERNAME}: нажмите Start — сервис сохранит только ваш
              Telegram ID и заведёт учётную запись автоматически.
            </p>
          </div>
        </section>

        {/* Частые вопросы */}
        <section className="sale-section" aria-labelledby="sale-faq">
          <p className="sale-kicker sale-kicker-center">Частые вопросы</p>
          <h2 id="sale-faq" className="sale-h2">
            Коротко о главном
          </h2>
          <div className="sale-faq">
            {FAQ.map((f) => (
              <details key={f.q} className="sale-faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* Подвал: документы и оговорка */}
      <footer className="sale-foot">
        <p>
          Money Wise — учебный инструмент для личного учёта. Расчёты условные: доходность накоплений принята за 8%
          годовых. Это не финансовая консультация и не обещание дохода.
        </p>
        <nav aria-label="Правовая информация">
          <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">
            {TERMS_LABEL}
          </a>
          <span aria-hidden> · </span>
          <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
            {PRIVACY_LABEL}
          </a>
          <span aria-hidden> · </span>
          <a href="https://t.me/KhorolAll" target="_blank" rel="noopener noreferrer">
            Связь с разработчиком
          </a>
        </nav>
      </footer>

      {/* Заглушка оплаты: честно говорим, что платёжная система подключается */}
      {stubOpen && (
        <div
          className="sale-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sale-stub-h"
          onClick={() => setStubOpen(false)}
        >
          <div className="sale-modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="sale-modal-x" onClick={() => setStubOpen(false)} aria-label="Закрыть">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <p className="sale-stub-tag">Оплата подключается</p>
            <h2 id="sale-stub-h" className="sale-modal-title">
              Оплата пока недоступна
            </h2>
            <p className="sale-modal-text">
              Мы как раз подключаем платёжную систему и не хотим принимать деньги до готовности. Напишите{" "}
              <a href="https://t.me/KhorolAll" target="_blank" rel="noopener noreferrer">
                @KhorolAll
              </a>{" "}
              — подскажем, как получить доступ сейчас, и сообщим, когда оплата откроется на сайте.
            </p>
            <p className="sale-modal-text sale-modal-note">
              Дальше будет так: вы оплачиваете здесь → получаете ссылку на бота @{TG_BOT_USERNAME} → нажимаете Start —
              сервис сохраняет только ваш Telegram ID, и учётная запись заводится автоматически.
            </p>
            <div className="sale-modal-btns">
              <a href="https://t.me/KhorolAll" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Написать @KhorolAll
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => setStubOpen(false)}>
                Понятно
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
