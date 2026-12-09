import { sql } from '@/lib/server/db';
import { fail, ip, j } from '@/lib/server/http';
import { hashPassword, hashResetCode, limited, publicUser, rowToUser, sameResetHash, signToken } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Шаг 2 восстановления: проверяем код и ставим новый пароль.
// После успеха все ранее выданные токены недействительны (меняется версия пароля).
export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    const login = String(b?.login ?? '').trim().toLowerCase();
    const code = String(b?.code ?? '').trim();
    const password = String(b?.password ?? '');
    if (!/^[a-z0-9_.-]{3,32}$/.test(login)) return j({ error: 'Логин: 3–32 символа, латиница, цифры и _ . -' }, 400);
    if (!/^\d{6}$/.test(code)) return j({ error: 'Код — 6 цифр из сообщения бота.' }, 400);
    if (password.length < 6 || password.length > 100) return j({ error: 'Пароль должен быть не короче 6 символов.' }, 400);
    if (await limited('confirmip:' + ip(req), 30, 3600)) return j({ error: 'Слишком много попыток. Попробуйте позже.' }, 429);

    const s = await sql();
    const rows = (await s`SELECT * FROM password_resets WHERE login = ${login} LIMIT 1`) as Record<string, unknown>[];
    const row = rows[0];
    if (!row || Number(row.expires) < Date.now()) {
      return j({ error: 'Код истёк или не запрашивался. Запросите новый.' }, 400);
    }
    const attempts = Number(row.attempts ?? 0);
    if (attempts >= 5) {
      await s`DELETE FROM password_resets WHERE login = ${login}`;
      return j({ error: 'Слишком много неверных попыток. Запросите новый код.' }, 429);
    }
    if (!sameResetHash(hashResetCode(login, code), String(row.code_hash))) {
      await s`UPDATE password_resets SET attempts = attempts + 1 WHERE login = ${login}`;
      const left = 4 - attempts;
      return j({ error: left > 0 ? `Неверный код. Осталось попыток: ${left}.` : 'Неверный код. Запросите новый.' }, 400);
    }

    const { salt, hash } = hashPassword(password);
    const upd = (await s`UPDATE users SET salt = ${salt}, hash = ${hash}, token_version = token_version + 1
      WHERE login = ${login} RETURNING *`) as Record<string, unknown>[];
    await s`DELETE FROM password_resets WHERE login = ${login}`;
    if (!upd[0]) return j({ error: 'Аккаунт не найден.' }, 404);
    const user = rowToUser(upd[0]);
    return j({ token: signToken(user.id, 60, user.tokenVersion ?? 0), user: publicUser(user) });
  } catch (e) {
    return fail(e);
  }
}
