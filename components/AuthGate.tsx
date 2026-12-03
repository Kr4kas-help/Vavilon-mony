"use client";

import { useState } from "react";
import { useAuth } from "@/lib/store";
import { initData } from "@/lib/tg";
import { Ziggurat } from "./Art";

// Экран загрузки: полноэкранная картинка с названием поверх неё.
function Splash() {
  return (
    <div className="splash">
      <div className="splash-veil" aria-hidden />
      <div className="splash-center">
        <p className="splash-title">Money Wise</p>
        <span className="splash-line" aria-hidden />
        <p className="splash-sub">Из долгов — к мечте</p>
      </div>
    </div>
  );
}

function AuthScreen() {
  const a = useAuth();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inTg = !!initData();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const err = await a.signIn(mode, login, password);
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
          <p className="mt-4 text-center text-ink/50" style={{ fontSize: "var(--fs-small)" }}>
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

        <div className="mt-6 grid grid-cols-2 gap-2" role="group" aria-label="Вход или регистрация">
          <button
            type="button"
            className={"btn " + (mode === "register" ? "btn-primary" : "btn-ghost")}
            aria-pressed={mode === "register"}
            onClick={() => setMode("register")}
          >
            Регистрация
          </button>
          <button
            type="button"
            className={"btn " + (mode === "login" ? "btn-primary" : "btn-ghost")}
            aria-pressed={mode === "login"}
            onClick={() => setMode("login")}
          >
            Вход
          </button>
        </div>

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
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">Пароль</span>
            <input
              className="field"
              type="password"
              value={password}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              placeholder="Не короче 6 символов"
              onChange={(e) => setPassword(e.target.value)}
            />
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

        <div className="mt-6 border-t border-[rgba(217,164,65,0.28)] pt-4 text-center">
          <button type="button" className="text-[#F0C66A] underline underline-offset-4" onClick={a.continueLocal}>
            Продолжить без аккаунта
          </button>
          <p className="mt-1 text-ink/60" style={{ fontSize: "var(--fs-small)" }}>
            Данные будут храниться только на этом устройстве.
          </p>
        </div>
        <p className="mt-4 text-center text-ink/50" style={{ fontSize: "var(--fs-small)" }}>
          Расчёты учебные и не являются финансовой консультацией.
        </p>
      </div>
    </div>
  );
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <Splash />;
  if (status === "guest") return <AuthScreen />;
  return <>{children}</>;
}
