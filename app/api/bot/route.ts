import {
  HELP_TEXT,
  PRIVACY_BUTTON,
  PRIVACY_URL,
  replyKeyboard,
  TERMS_BUTTON,
  TERMS_URL,
  tgApi,
  webhookSecret,
} from '@/lib/server/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    if (req.headers.get('x-telegram-bot-api-secret-token') !== webhookSecret()) {
      return new Response('forbidden', { status: 403 });
    }
    const u = await req.json().catch(() => null);
    const m = u?.message;
    const chat = m?.chat?.id;
    if (!chat || m?.chat?.type !== 'private') return new Response('ok');

    const name = m.from?.first_name ? ', ' + m.from.first_name : '';
    const raw = String(m?.text || '').trim();
    // Текст кнопки приходит как обычное сообщение и начинается со значка (🔒, 📄):
    // убираем значок и сравниваем без него. Команды со слэшем не трогаем.
    const text = raw.startsWith('/') ? raw.toLowerCase() : raw.replace(/^[^\p{L}\p{N}]+/u, '').toLowerCase();

    if (text === PRIVACY_BUTTON.toLowerCase()) {
      await tgApi('sendMessage', {
        chat_id: chat,
        text: '🔒 Политика конфиденциальности: какие данные приложение получает, зачем они нужны и как хранятся.',
        reply_markup: {
          inline_keyboard: [[{ text: 'Открыть политику', url: PRIVACY_URL }]],
        },
      });
      return new Response('ok');
    }

    if (text === TERMS_BUTTON.toLowerCase()) {
      await tgApi('sendMessage', {
        chat_id: chat,
        text: '📄 Пользовательское соглашение: правила пользования Money Wise.',
        reply_markup: {
          inline_keyboard: [[{ text: 'Открыть соглашение', url: TERMS_URL }]],
        },
      });
      return new Response('ok');
    }

    if (text === '/help' || text.startsWith('/help@') || text === 'помощь') {
      await tgApi('sendMessage', { chat_id: chat, text: HELP_TEXT, reply_markup: replyKeyboard });
      return new Response('ok');
    }

    // Всё остальное — приветствие: кнопка приложения и документы.
    await tgApi('sendMessage', {
      chat_id: chat,
      text:
        'Добро пожаловать' +
        name +
        '! 👋\n\nMoney Wise поможет выбраться из долгов, собрать план и накопить на мечту.\n\n' +
        'Кнопки всегда под рукой, под полем ввода:\n' +
        '🏰 Открыть Money Wise — приложение.\n' +
        '🔒 Политика конфиденциальности и 📄 Пользовательское соглашение — документы.\n\n' +
        'Пользуясь приложением, вы принимаете эти документы.',
      reply_markup: replyKeyboard,
    });
  } catch {}
  return new Response('ok');
}
