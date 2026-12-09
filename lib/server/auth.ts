import crypto from 'node:crypto';
import { sql } from './db';

export type User = {
  id: string;
  login: string | null;
  salt?: string;
  hash?: string;
  tg?: number;
  name?: string;
  // Никнейм Telegram (@name) — запасной ключ входа, если ID почему-то не совпал.
  username?: string;
  created: number;
  // Версия токенов: смена пароля увеличивает её — старые токены перестают работать.
  tokenVersion?: number;
};

export function rowToUser(r: Record<string, unknown>): User {
  return {
    id: String(r.id),
    login: r.login ? String(r.login) : null,
    salt: r.salt ? String(r.salt) : undefined,
    hash: r.hash ? String(r.hash) : undefined,
    tg: r.tg ? Number(r.tg) : undefined,
    name: r.name ? String(r.name) : undefined,
    username: r.username ? String(r.username) : undefined,
    created: Number(r.created),
    tokenVersion: r.token_version === undefined || r.token_version === null ? 0 : Number(r.token_version),
  };
}

export async function userById(id: string): Promise<User | null> {
  const s = await sql();
  const rows = (await s`SELECT * FROM users WHERE id = ${id} LIMIT 1`) as Record<string, unknown>[];
  return rows[0] ? rowToUser(rows[0]) : null;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('NO_SECRET');
  return s;
}

const b64 = (b: Buffer) => b.toString('base64url');

// Токен подписан HMAC: подделать нельзя, но украсть можно — поэтому в теле
// живёт version пароля. Сменили пароль — все выданные ранее токены недействительны.
export function signToken(uid: string, days = 60, tv = 0): string {
  const body = b64(Buffer.from(JSON.stringify({ u: uid, e: Date.now() + days * 86400000, tv })));
  const sig = b64(crypto.createHmac('sha256', secret()).update(body).digest());
  return body + '.' + sig;
}

export function readToken(token: string | null): { id: string; tv: number } | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const good = crypto.createHmac('sha256', secret()).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== good.length || !crypto.timingSafeEqual(given, good)) return null;
  try {
    const d = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (typeof d.u !== 'string' || typeof d.e !== 'number' || d.e < Date.now()) return null;
    return { id: d.u, tv: typeof d.tv === 'number' && Number.isFinite(d.tv) ? Math.max(0, Math.floor(d.tv)) : 0 };
  } catch {
    return null;
  }
}

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function checkPassword(password: string, salt: string, hash: string): boolean {
  const h = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return h.length === expected.length && crypto.timingSafeEqual(h, expected);
}

// Вход по Telegram: у каждого аккаунта Telegram — свой аккаунт в приложении.
// Порядок поиска: сначала по ID, потом по никнейму (человек мог раньше завести
// аккаунт по логину и паролю), иначе создаём новый.
export type TgIdentity = { id: number; name: string; username: string | null };

export async function userFromTelegram(tg: TgIdentity): Promise<User> {
  const s = await sql();
  const byId = (await s`SELECT * FROM users WHERE tg = ${String(tg.id)} LIMIT 1`) as Record<string, unknown>[];
  if (byId[0]) {
    const user = rowToUser(byId[0]);
    // Имя и никнейм могли измениться в Telegram — обновляем.
    if (user.name !== tg.name || (tg.username && user.username !== tg.username)) {
      await s`UPDATE users SET name = ${tg.name}, username = ${tg.username ?? user.username ?? null} WHERE id = ${user.id}`;
      user.name = tg.name;
      user.username = tg.username ?? user.username;
    }
    return user;
  }

  // Никнейм уникален в Telegram: по нему находим старый аккаунт без привязки ID.
  if (tg.username) {
    const byName = (await s`SELECT * FROM users WHERE tg IS NULL AND lower(username) = ${tg.username} LIMIT 1`) as Record<string, unknown>[];
    if (byName[0]) {
      const user = rowToUser(byName[0]);
      const taken = (await s`SELECT 1 FROM users WHERE tg = ${String(tg.id)} LIMIT 1`) as unknown[];
      if (taken.length === 0) {
        await s`UPDATE users
          SET tg = ${String(tg.id)}, username = ${tg.username}, name = COALESCE(NULLIF(name, ''), ${tg.name})
          WHERE id = ${user.id}`;
        user.tg = tg.id;
        user.username = tg.username;
        return user;
      }
    }
  }

  // Совсем новый человек. Никнейм не пишем в колонку username, если он уже занят
  // другим аккаунтом: иначе два человека делят один ключ входа.
  const nameTaken = tg.username
    ? ((await s`SELECT 1 FROM users WHERE lower(username) = ${tg.username} LIMIT 1`) as unknown[]).length > 0
    : false;
  const user: User = {
    id: crypto.randomUUID(),
    login: null,
    tg: tg.id,
    name: tg.name,
    username: tg.username && !nameTaken ? tg.username : undefined,
    created: Date.now(),
  };
  await s`INSERT INTO users (id, login, tg, name, username, created)
    VALUES (${user.id}, NULL, ${String(tg.id)}, ${tg.name}, ${user.username ?? null}, ${user.created}::bigint)
    ON CONFLICT (tg) DO NOTHING`;
  // Параллельный запрос мог создать того же человека — перечитываем по ID.
  const again = (await s`SELECT * FROM users WHERE tg = ${String(tg.id)} LIMIT 1`) as Record<string, unknown>[];
  return again[0] ? rowToUser(again[0]) : user;
}

export async function userFromRequest(req: Request): Promise<User | null> {
  const h = req.headers.get('authorization') || '';
  const tok = readToken(h.startsWith('Bearer ') ? h.slice(7) : null);
  if (!tok) return null;
  const user = await userById(tok.id);
  // Токен, выданный до смены пароля, не принимаем.
  if (!user || (user.tokenVersion ?? 0) !== tok.tv) return null;
  return user;
}

export function publicUser(u: User) {
  return {
    id: u.id,
    login: u.login,
    name: u.name ?? null,
    username: u.username ?? null,
    tg: !!u.tg,
    hasPassword: !!u.hash,
  };
}

// Проверка подписи данных Telegram Mini App (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
export function verifyInitData(initData: string): { id: number; name: string; username: string | null } | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const check = Array.from(params.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const calc = crypto.createHmac('sha256', key).update(check).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== calc.length || !crypto.timingSafeEqual(given, calc)) return null;
  const age = Date.now() / 1000 - Number(params.get('auth_date') || 0);
  if (!(age < 86400)) return null;
  try {
    const u = JSON.parse(params.get('user') || 'null');
    if (!u || typeof u.id !== 'number') return null;
    const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || 'Друг';
    return {
      id: Number(u.id),
      name: String(name).slice(0, 60),
      username: typeof u.username === 'string' && u.username ? u.username.toLowerCase().slice(0, 32) : null,
    };
  } catch {
    return null;
  }
}

// Ограничение числа попыток: true, если лимит превышен.
export async function limited(key: string, max: number, seconds: number): Promise<boolean> {
  const s = await sql();
  const now = Date.now();
  const until = now + seconds * 1000;
  const rows = (await s`
    INSERT INTO rate_limits (key, n, expires) VALUES (${key}, 1, ${until}::bigint)
    ON CONFLICT (key) DO UPDATE SET
      n = CASE WHEN rate_limits.expires < ${now}::bigint THEN 1 ELSE rate_limits.n + 1 END,
      expires = CASE WHEN rate_limits.expires < ${now}::bigint THEN ${until}::bigint ELSE rate_limits.expires END
    RETURNING n`) as Record<string, unknown>[];
  return Number(rows[0]?.n ?? 0) > max;
}

// Код восстановления пароля: 6 цифр, хранится только в виде хэша, живёт 10 минут.
export function resetCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashResetCode(login: string, code: string): string {
  return crypto.createHmac('sha256', secret()).update('reset:' + login + ':' + code).digest('hex');
}

export function sameResetHash(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && ba.length > 0 && crypto.timingSafeEqual(ba, bb);
}

// Вход с сайта через Telegram Login Widget: подпись считается иначе, чем в Mini App
// (https://core.telegram.org/widgets/login) — ключом служит SHA-256(токена бота).
export function verifyTelegramWidget(raw: Record<string, unknown>): { id: number; name: string; username: string | null } | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const hash = typeof raw.hash === 'string' ? raw.hash : '';
  if (!hash) return null;
  const check = Object.keys(raw)
    .filter((k) => k !== 'hash')
    .sort()
    .map((k) => k + '=' + String(raw[k]))
    .join('\n');
  const key = crypto.createHash('sha256').update(token).digest();
  const calc = crypto.createHmac('sha256', key).update(check).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== calc.length || !crypto.timingSafeEqual(given, calc)) return null;
  const now = Date.now() / 1000;
  const age = now - Number(raw.auth_date || 0);
  // Код подтверждения живёт сутки; лёгкий запас на рассинхрон часов.
  if (!Number.isFinite(age) || age >= 86400 || age < -300) return null;
  const id = Number(raw.id);
  if (!Number.isFinite(id) || id <= 0) return null;
  const first = typeof raw.first_name === 'string' ? raw.first_name : '';
  const last = typeof raw.last_name === 'string' ? raw.last_name : '';
  const uname = typeof raw.username === 'string' && raw.username ? raw.username.toLowerCase().slice(0, 32) : null;
  const name = [first, last].filter(Boolean).join(' ').trim() || uname || 'Друг';
  return { id: Math.floor(id), name: String(name).slice(0, 60), username: uname };
}
