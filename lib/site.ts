// Публичные константы сайта (клиентская сторона).
// Ник бота для кнопки «Войти через Telegram» — можно переопределить переменной окружения.
export const TG_BOT_USERNAME = (process.env.NEXT_PUBLIC_TG_BOT || 'M0neyWisebot').replace(/^@/, '');
export const TG_WIDGET_SRC = 'https://telegram.org/js/telegram-widget.js?22';
