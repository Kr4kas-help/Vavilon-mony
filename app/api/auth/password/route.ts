import { sql } from '@/lib/server/db';
import { fail, j } from '@/lib/server/http';
import { checkPassword, hashPassword, limited, publicUser, rowToUser, signToken, userFromRequest } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Смена пароля в аккаунте. Если у аккаунта ещё нет пароля (вход только через Telegram) —
// задаём первый пароль без «текущего». Остальные сессии после смены пароля не действуют.
export async function POST(req: Request) {
  try {
    const user = await userFromRequest(req);
    if (!user) return j({ error: 'Требуется вход.' }, 401);
    const b = await req.json().catch(() => null);
    const current = String(b?.currentPassword ?? '');
    const next = String(b?.newPassword ?? '');
    if (next.length < 6 || next.length > 100) return j({ error: 'Пароль должен быть не короче 6 символов.' }, 400);
    if (await limited('pw:' + user.id, 10, 600)) return j({ error: 'Слишком много попыток. Подождите 10 минут.' }, 429);

    if (user.hash) {
      if (!user.salt || !checkPassword(current, user.salt, user.hash)) {
        return j({ error: 'Текущий пароль неверный.' }, 401);
      }
    }

    const { salt, hash } = hashPassword(next);
    const s = await sql();
    const upd = (await s`UPDATE users SET salt = ${salt}, hash = ${hash}, token_version = token_version + 1
      WHERE id = ${user.id} RETURNING *`) as Record<string, unknown>[];
    const fresh = upd[0] ? rowToUser(upd[0]) : null;
    if (!fresh) return j({ error: 'Аккаунт не найден.' }, 404);
    return j({ ok: true, token: signToken(fresh.id, 60, fresh.tokenVersion ?? 0), user: publicUser(fresh) });
  } catch (e) {
    return fail(e);
  }
}
