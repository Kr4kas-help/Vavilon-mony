"use client";

import { useState } from "react";
import { useAuth } from "@/lib/store";

type ApiData = { error?: string; token?: string; user?: import("@/lib/store").PublicUser; sent?: boolean };

// «Забыли пароль»: код в Telegram → новый пароль.
// После подтверждения человек сразу входит — данные подтягиваются из аккаунта.
export default function ResetPanel({ login: initialLogin, onBack }: { login: string; onBack: () => void }) {
  const a = useAuth();
  const [step, setStep] = useState<"ask" | "code">("ask");
  const [login, setLogin] = useState(initialLogin);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState(false);

  const post = async (path: string, body: unknown): Promise<{ ok: boolean; data: ApiData }> => {
    try {
      const r = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return { ok: r.ok, data: (await r.json().catch(() => ({}))) as ApiData };
    } catch {
      return { ok: false, data: { error: "Нет соединения с сервером." } };
    }
  };

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const { ok, data } = await post("/api/auth/reset/start", { login });
    setBusy(false);
    if (!ok || !data.sent) {
      setError(data.error || "Не удалось отправить код.");
      return;
    }
    setSentTo(true);
    setStep("code");
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (password !== repeat) {
      setError("Пароли не совпадают.");
      return;
    }
    setBusy(true);
    const { ok, data } = await post("/api/auth/reset/confirm", { login, code, password });
    if (!ok || !data.token || !data.user) {
      setBusy(false);
      setError(data.error || "Не удалось сменить пароль.");
      return;
    }
    const err = await a.adoptSession(data.token, data.user);
    if (err) {
      setBusy(false);
      setError(err);
    }
    // При успехе приложение перейдёт внутрь — компонент размонтируется.
  };

  if (step === "ask") {
    return (
      <form onSubmit={sendCode} className="mt-5 space-y-4">
        <p className="text-ink/75" style={{ fontSize: "var(--fs-small)" }}>
          Укажите логин — пришлем 6-значный код в Telegram-чат с ботом @M0neyWisebot. Подходит для аккаунтов,
          привязанных к Telegram.
        </p>
        <label className="block">
          <span className="mb-1 block font-medium">Логин</span>
          <input
            className="field"
            value={login}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="Например, ivan_77"
            onChange={(e) => setLogin(e.target.value)}
          />
        </label>
        {error && (
          <p className="text-rose" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy} style={{ opacity: busy ? 0.6 : 1 }}>
          {busy ? "Отправляем…" : "Получить код в Telegram"}
        </button>
        <div className="text-center">
          <button type="button" className="linklike" onClick={onBack}>
            Вспомнил пароль — войти
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={confirm} className="mt-5 space-y-4">
      <p className="text-ink/75" style={{ fontSize: "var(--fs-small)" }}>
        {sentTo ? "Код отправлен. Проверьте чат с ботом @M0neyWisebot." : "Введите код и новый пароль."}
      </p>
      <label className="block">
        <span className="mb-1 block font-medium">Код из Telegram</span>
        <input
          className="field tracking-[0.35em]"
          value={code}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          maxLength={6}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">Новый пароль</span>
        <span className="pwd-wrap">
          <input
            className="field"
            type={show ? "text" : "password"}
            value={password}
            autoComplete="new-password"
            placeholder="Не короче 6 символов"
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="pwd-eye" aria-label={show ? "Скрыть пароль" : "Показать пароль"} onClick={() => setShow((v) => !v)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {show ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 9.8 6.9a16.6 16.6 0 0 1-3 4M6.6 6.6A16 16 0 0 0 2.2 12C3 14.5 7 19 12 19c1.4 0 2.7-.3 3.9-.9" />
                </>
              ) : (
                <>
                  <path d="M2.2 12C3 9.4 7 5 12 5s9 4.4 9.8 7c-.8 2.6-4.8 7-9.8 7s-9-4.4-9.8-7z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        </span>
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">Повторите пароль</span>
        <input
          className="field"
          type={show ? "text" : "password"}
          value={repeat}
          autoComplete="new-password"
          placeholder="Так же, как выше"
          onChange={(e) => setRepeat(e.target.value)}
        />
      </label>
      {error && (
        <p className="text-rose" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={busy} style={{ opacity: busy ? 0.6 : 1 }}>
        {busy ? "Проверяем…" : "Сменить пароль и войти"}
      </button>
      <div className="flex items-center justify-between" style={{ fontSize: "var(--fs-small)" }}>
        <button type="button" className="linklike" onClick={() => sendCode()} disabled={busy}>
          Отправить код ещё раз
        </button>
        <button type="button" className="linklike" onClick={onBack}>
          Ко входу
        </button>
      </div>
    </form>
  );
}
