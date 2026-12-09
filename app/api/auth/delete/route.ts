import { sql } from '@/lib/server/db';
import { fail, j } from '@/lib/server/http';
import { limited, userFromRequest } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Удаление аккаунта и всех его данных: профиль, аккаунт, незавершённые сбросы пароля.
export async function DELETE(req: Request) {
  try {
    const user = await userFromRequest(req);
    if (!user) return j({ error: 'Требуется вход.' }, 401);
    if (await limited('del:' + user.id, 5, 3600)) return j({ error: 'Слишком много попыток. Попробуйте позже.' }, 429);

    const s = await sql();
    await s`DELETE FROM profiles WHERE user_id = ${user.id}`;
    if (user.login) await s`DELETE FROM password_resets WHERE login = ${user.login}`;
    await s`DELETE FROM users WHERE id = ${user.id}`;
    return j({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
