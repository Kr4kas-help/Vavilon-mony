"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/store";
import { initData } from "@/lib/tg";
import { PRIVACY_ACC, PRIVACY_URL, TERMS_ACC, TERMS_URL } from "@/lib/legal";
import { Ziggurat } from "./Art";
import TelegramLogin from "./TelegramLogin";
import ResetPanel from "./ResetPanel";

// Показать/скрыть пароль — общий глаз для поля ввода.
function PwdEye({ show, onToggle }: { show: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="pwd-eye" aria-label={show ? "Скрыть пароль" : "Показать пароль"} onClick={onToggle}>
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
  );
}

// Экран загрузки: полноэкранная картинка как есть — название уже в ней.
function Splash() {
  return (
    <div className="splash" role="img" aria-label="Money Wise. Из долгов — к мечте">
      <h1 className="sr-only">Money Wise</h1>
    </div>
  );
}

// Документы на экране входа: человек принимает их, когда входит или регистрируется.
function Legal() {
  return (
    <p className="auth-legal">
      Входя или регистрируясь, вы принимаете{" "}
      <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">
        {TERMS_ACC.toLowerCase()}
      </a>{" "}
      и{" "}
      <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
        {PRIVACY_ACC.toLowerCase()}
      </a>
      .
    </p>
  );
}

function AuthScreen() {
  const a = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "reset">("register");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inTg = !!initData();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanLogin = login.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,32}$/.test(cleanLogin)) {
      setError("Логин: 3–32 символа, латиница, цифры и символы _ . -");
      return;
    }
    if (password.length < 6) {
      setError("Пароль должен быть не короче 6 символов.");
      return;
    }
    setBusy(true);
    setError("");
    const err = await a.signIn(mode === "register" ? "register" : "login", cleanLogin, password);
    if (err) {
      setError(err);
      setBusy(false);
    }
  };

  const viaTelegram = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const err = await a.signInTelegram();
    if (err) {
      setError(err);
      setBusy(false);
    }
  };

  // Внутри Telegram аккаунт уже известен: вход по ID и никнейму, без логина и пароля.
  if (inTg) {
    return (
      <div className="grid min-h-screen place-items-center px-4 py-8">
        <div className="card w-full max-w-md p-6 sm:p-8">
          <Ziggurat className="mx-auto h-24 w-auto" />
          <h1 className="mt-2 text-center">Money Wise</h1>
          <p className="mt-1 text-center text-ink/70">Шаг за шагом — к финансовой свободе</p>
          <p className="mt-5 text-center text-ink/70" style={{ fontSize: "var(--fs-small)" }}>
            Вход по вашему аккаунту Telegram: у каждого человека здесь свой профиль.
          </p>
          {error && (
            <p className="mt-3 text-rose" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy}
            style={{ opacity: busy ? 0.6 : 1 }}
            onClick={viaTelegram}
          >
            {busy ? "Подождите…" : "Войти через Telegram"}
          </button>
          <div className="mt-6 border-t border-[rgba(217,164,65,0.28)] pt-4 text-center">
            <button type="button" className="text-[#F0C66A] underline underline-offset-4" onClick={a.continueLocal}>
              Продолжить без аккаунта
            </button>
            <p className="mt-1 text-ink/60" style={{ fontSize: "var(--fs-small)" }}>
              Данные будут храниться только на этом устройстве.
            </p>
          </div>
          <Legal />
          <p className="mt-3 text-center text-ink/50" style={{ fontSize: "var(--fs-small)" }}>
            Расчёты учебные и не являются финансовой консультацией.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-8">
        <div className="card w-full max-w-md p-6 sm:p-8">
        <Ziggurat className="mx-auto h-24 w-auto" />
        <h1 className="mt-2 text-center">Money Wise</h1>
        <p className="mt-1 text-center text-ink/70">Шаг за шагом — к финансовой свободе</p>

        {mode !== "reset" && (
          <>
            <div className="mt-6">
              <TelegramLogin onError={setError} />
              <p className="mt-1.5 text-center text-ink/55" style={{ fontSize: "var(--fs-small)" }}>
                Тот же аккаунт и те же данные, что в мини-приложении.
                <br />
                Если кнопка не появляется — войдите по логину и паролю ниже.
              </p>
              <div className="auth-divider">или по логину и паролю</div>
            </div>

            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Вход или регистрация">
              <button
                type="button"
                className={"btn " + (mode === "register" ? "btn-primary" : "btn-ghost")}
                aria-pressed={mode === "register"}
                onClick={() => { setMode("register"); setError(""); }}
              >
                Регистрация
              </button>
              <button
                type="button"
                className={"btn " + (mode === "login" ? "btn-primary" : "btn-ghost")}
                aria-pressed={mode === "login"}
                onClick={() => { setMode("login"); setError(""); }}
              >
                Вход
              </button>
            </div>
          </>
        )}

        {mode === "reset" ? (
          <ResetPanel login={login} onBack={() => { setMode("login"); setError(""); }} />
        ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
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
            <span className="hint">3–32 символа: латиница, цифры и символы _ . -</span>
          </label>
          <label className="block">
            <span className="mb-1 flex items-center justify-between gap-2">
              <span className="font-medium">Пароль</span>
              {mode === "login" && (
                <button type="button" className="linklike" style={{ fontSize: "var(--fs-small)" }} onClick={() => { setMode("reset"); setError(""); }}>
                  Забыли пароль?
                </button>
              )}
            </span>
            <span className="pwd-wrap">
              <input
                className="field"
                type={show ? "text" : "password"}
                value={password}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder="Не короче 6 символов"
                onChange={(e) => setPassword(e.target.value)}
              />
              <PwdEye show={show} onToggle={() => setShow((v) => !v)} />
            </span>
            {mode === "register" && <span className="hint">Минимум 6 символов. Пароль хранится только в виде хэша.</span>}
          </label>
          {mode === "register" && (
            <p className="text-ink/70" style={{ fontSize: "var(--fs-small)" }}>
              По этому логину и паролю вы сможете войти с любого устройства и получить все свои данные.
            </p>
          )}
          {error && (
            <p className="text-rose" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={busy} style={{ opacity: busy ? 0.6 : 1 }}>
            {busy ? "Подождите…" : mode === "register" ? "Создать аккаунт" : "Войти"}
          </button>
        </form>
        )}

        <div className="mt-6 border-t border-[rgba(217,164,65,0.28)] pt-4 text-center">
          <button type="button" className="text-[#F0C66A] underline underline-offset-4" onClick={a.continueLocal}>
            Продолжить без аккаунта
          </button>
          <p className="mt-1 text-ink/60" style={{ fontSize: "var(--fs-small)" }}>
            Данные будут храниться только на этом устройстве.
          </p>
        </div>
        <Legal />
        <p className="mt-3 text-center text-ink/50" style={{ fontSize: "var(--fs-small)" }}>
          Расчёты учебные и не являются финансовой консультацией.
        </p>
      </div>
    </div>
  );
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const path = usePathname() || "/";
  // Публичные страницы (продажник) открыты без входа.
  if (path === "/sale") return <>{children}</>;
  if (status === "loading") return <Splash />;
  if (status === "guest") return <AuthScreen />;
  return <>{children}</>;
}
