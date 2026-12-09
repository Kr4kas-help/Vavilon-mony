import { sql } from '@/lib/server/db';
import { fail, ip, j } from '@/lib/server/http';
import { limited, publicUser, signToken, userFromTelegram, verifyTelegramWidget } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Вход с сайта через кнопку «Войти через Telegram» (Login Widget).
// Возвращает тот же аккаунт, что и мини-приложение: данные сохраняются и подтягиваются.
export async function POST(req: Request) {
  try {
    if (await limited('tgwidget:ip:' + ip(req), 30, 3600)) {
      return j({ error: 'Слишком много попыток. Попробуйте позже.' }, 429);
    }
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== 'object' || Array.isArray(b)) return j({ error: 'Некорректные данные.' }, 400);
    const tg = verifyTelegramWidget(b as Record<string, unknown>);
    if (!tg) return j({ error: 'Не удалось подтвердить вход через Telegram.' }, 401);
    if (await limited('tgwidget:' + tg.id, 20, 3600)) {
      return j({ error: 'Слишком много попыток. Попробуйте позже.' }, 429);
    }

    const user = await userFromTelegram(tg);
    const s = await sql();
    const rows = (await s`SELECT 1 FROM profiles WHERE user_id = ${user.id} LIMIT 1`) as unknown[];
    return j({
      token: signToken(user.id, 60, user.tokenVersion ?? 0),
      user: publicUser(user),
      hasProfile: rows.length > 0,
    });
  } catch (e) {
    return fail(e);
  }
}
