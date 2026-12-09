import { sql } from '@/lib/server/db';
import { fail, j } from '@/lib/server/http';
import { publicUser, signToken, userFromTelegram, verifyInitData } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Вход внутри Telegram Mini App. Каждый аккаунт Telegram — отдельный аккаунт
// в приложении: сначала ищем по ID, потом по никнейму, иначе создаём новый.
// Данные другого человека здесь появиться не могут: окно только для того, кто открыл приложение.
export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    const tg = typeof b?.initData === 'string' ? verifyInitData(b.initData) : null;
    if (!tg) return j({ error: 'Не удалось подтвердить вход через Telegram. Откройте приложение из бота.' }, 401);

    const user = await userFromTelegram(tg);
    const s = await sql();
    // Есть ли у человека сохранённый профиль — по этому признаку решаем,
    // показать ему экран знакомства или сразу его данные.
    const rows = (await s`SELECT 1 FROM profiles WHERE user_id = ${user.id} LIMIT 1`) as unknown[];
    return j({ token: signToken(user.id, 60, user.tokenVersion ?? 0), user: publicUser(user), hasProfile: rows.length > 0 });
  } catch (e) {
    return fail(e);
  }
}
