import { sql } from '@/lib/server/db';
import { tgApi } from '@/lib/server/bot';
import { fail, ip, j } from '@/lib/server/http';
import { hashResetCode, limited, resetCode, rowToUser } from '@/lib/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Шаг 1 восстановления пароля: шлём 6-значный код в Telegram.
// Работает только для аккаунтов с привязкой к Telegram — другого честного канала нет.
export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    const login = String(b?.login ?? '').trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,32}$/.test(login)) return j({ error: 'Логин: 3–32 символа, латиница, цифры и _ . -' }, 400);
    if (await limited('resetip:' + ip(req), 10, 3600)) return j({ error: 'Слишком много попыток. Попробуйте позже.' }, 429);
    if (await limited('resetlogin:' + login, 3, 3600)) {
      return j({ error: 'Код уже отправлялся. Проверьте чат с ботом — код действует 10 минут.' }, 429);
    }

    const s = await sql();
    const rows = (await s`SELECT * FROM users WHERE login = ${login} LIMIT 1`) as Record<string, unknown>[];
    const user = rows[0] ? rowToUser(rows[0]) : null;
    if (!user) return j({ error: 'Аккаунт с таким логином не найден.' }, 404);
    if (!user.tg) {
      return j(
        { error: 'Этот аккаунт не привязан к Telegram, поэтому код некуда отправить. Напишите в поддержку: t.me/KhorolAll' },
        400,
      );
    }

    const code = resetCode();
    await s`INSERT INTO password_resets (login, code_hash, expires, attempts)
      VALUES (${login}, ${hashResetCode(login, code)}, ${Date.now() + 10 * 60_000}::bigint, 0)
      ON CONFLICT (login) DO UPDATE SET
        code_hash = EXCLUDED.code_hash, expires = EXCLUDED.expires, attempts = 0`;

    const r = await tgApi('sendMessage', {
      chat_id: user.tg,
      text:
        'Money Wise: код для смены пароля — ' + code + '.\n\n' +
        'Код действует 10 минут. Если вы не запрашивали смену пароля, просто проигнорируйте это сообщение.',
    });
    if (!r.ok) {
      await s`DELETE FROM password_resets WHERE login = ${login}`;
      return j({ error: 'Не смог написать вам в Telegram. Откройте бота (t.me/M0neyWisebot), нажмите /start и попробуйте снова.' }, 502);
    }
    return j({ sent: true });
  } catch (e) {
    return fail(e);
  }
}
