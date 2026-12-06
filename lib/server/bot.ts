import crypto from 'node:crypto';

export const APP_URL = (process.env.APP_URL || 'https://vavilon-mony.vercel.app').replace(/\/$/, '');

// Документы бота. Ссылки постоянные, их можно менять без правок кода приложения.
export const PRIVACY_URL =
  process.env.PRIVACY_URL || 'https://telegra.ph/Politika-konfidencialnosti-12-06-96';
export const TERMS_URL =
  process.env.TERMS_URL || 'https://telegra.ph/Polzovatelskoe-soglashenie-12-06-64';

export function webhookSecret(): string {
  const s = process.env.SESSION_SECRET || '';
  return crypto.createHmac('sha256', s).update('tg-webhook').digest('hex');
}

export async function tgApi(method: string, body: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('NO_BOT_TOKEN');
  const r = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; description?: string; result?: unknown };
}

export const openButton = {
  inline_keyboard: [[{ text: '🏰 Открыть Money Wise', web_app: { url: APP_URL } }]],
};

// Кнопки, которые всегда висят над полем ввода. Кнопка приложения — единственная
// web_app-кнопка в клавиатуре: Telegram разрешает её только так.
export const replyKeyboard = {
  keyboard: [
    [{ text: '🏰 Открыть Money Wise', web_app: { url: APP_URL } }],
    [{ text: '🔒 Политика конфиденциальности' }, { text: '📄 Пользовательское соглашение' }],
  ],
  resize_keyboard: true,
  is_persistent: true,
};

export const PRIVACY_BUTTON = 'Политика конфиденциальности';
export const TERMS_BUTTON = 'Пользовательское соглашение';

export const HELP_TEXT =
  'Что умеет бот:\n\n' +
  '🏰 Открыть Money Wise — приложение: план на месяц, уроки, цели.\n' +
  '🔒 Политика конфиденциальности — какие данные приложение получает и как их хранит.\n' +
  '📄 Пользовательское соглашение — правила пользования приложением.\n\n' +
  'Команды: /start — начать, /help — эта справка.\n' +
  'Приложение работает и без бота: ' +
  APP_URL;
