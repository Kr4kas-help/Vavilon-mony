"use client";

import { useState } from "react";
import { useAuth } from "@/lib/store";

// Смена/задание пароля и удаление аккаунта — обычные пункты аккаунтной секции настроек.
export default function AccountPanels() {
  const a = useAuth();
  const hasPassword = !!a.user?.hasPassword;

  // --- Пароль ---
  const [pwOpen, setPwOpen] = useState(false);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [show, setShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const savePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (next.length < 6 || next.length > 100) {
      setPwMsg({ ok: false, text: "Пароль должен быть от 6 до 100 символов." });
      return;
    }
    if (next !== repeat) {
      setPwMsg({ ok: false, text: "Пароли не совпадают." });
      return;
    }
    setPwBusy(true);
    const err = await a.changePassword(cur, next);
    setPwBusy(false);
    if (err) {
      setPwMsg({ ok: false, text: err });
      return;
    }
    setPwMsg({ ok: true, text: "Пароль обновлён. На других устройствах выполнен выход." });
    setCur("");
    setNext("");
    setRepeat("");
    setPwOpen(false);
  };

  // --- Удаление аккаунта ---
  const expected = (a.user?.login ?? "УДАЛИТЬ").trim();
  const [delOpen, setDelOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const canDelete = confirmText.trim().toLowerCase() === expected.toLowerCase();

  const doDelete = async () => {
    if (!canDelete || delBusy) return;
    setDelBusy(true);
    setDelError("");
    const err = await a.deleteAccount();
    if (err) {
      setDelBusy(false);
      setDelError(err);
    }
    // При успехе экран входа откроется сам — состояние очищено внутри deleteAccount.
  };

  const eye = (
    <button type="button" className="pwd-eye" aria-label={show ? "Скрыть пароль" : "Показать пароль"} onClick={() => setShow((v) => !v)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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

  return (
    <>
      <section className="card p-5">
        <h2>{hasPassword ? "Сменить пароль" : "Задать пароль"}</h2>
        <p className="mt-2 text-ink/70" style={{ fontSize: "var(--fs-small)" }}>
          {hasPassword
            ? "После смены пароля все сессии на других устройствах завершатся."
            : "Сейчас вы входите только через Telegram. Задав пароль, сможете входить и по логину."}
        </p>
        {pwMsg && (
          <p className={"mt-2" + (pwMsg.ok ? " note-ok" : " text-rose")} role={pwMsg.ok ? "status" : "alert"}>
            {pwMsg.text}
          </p>
        )}
        {!pwOpen ? (
          <button type="button" className="btn btn-ghost mt-4" onClick={() => setPwOpen(true)}>
            {hasPassword ? "Сменить пароль" : "Задать пароль"}
          </button>
        ) : (
          <form onSubmit={savePw} className="mt-4 space-y-3">
            {hasPassword && (
              <label className="block">
                <span className="mb-1 block font-medium">Текущий пароль</span>
                <input className="field" type="password" value={cur} autoComplete="current-password" onChange={(e) => setCur(e.target.value)} />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block font-medium">Новый пароль</span>
              <span className="pwd-wrap">
                <input className="field" type={show ? "text" : "password"} value={next} autoComplete="new-password" placeholder="Не короче 6 символов" onChange={(e) => setNext(e.target.value)} />
                {eye}
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Повторите новый пароль</span>
              <span className="pwd-wrap">
                <input className="field" type={show ? "text" : "password"} value={repeat} autoComplete="new-password" placeholder="Так же, как выше" onChange={(e) => setRepeat(e.target.value)} />
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary" disabled={pwBusy} style={{ opacity: pwBusy ? 0.6 : 1 }}>
                {pwBusy ? "Сохраняем…" : "Сохранить пароль"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => { setPwOpen(false); setPwMsg(null); }}>
                Отмена
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card danger p-5">
        <h2>Удалить аккаунт</h2>
        <p className="mt-2 text-ink/70" style={{ fontSize: "var(--fs-small)" }}>
          Удаляются навсегда: профиль, анкета, план, доли бюджета, история и все привязки. Восстановить данные
          нельзя. Если снова войдёте через Telegram, начнётся чистый профиль.
        </p>
        {!delOpen ? (
          <button type="button" className="danger-btn mt-4" onClick={() => setDelOpen(true)}>
            Удалить аккаунт навсегда
          </button>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="mb-1 block font-medium">Введите «{expected}», чтобы подтвердить</span>
              <input
                className="field"
                value={confirmText}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                placeholder={expected}
                onChange={(e) => setConfirmText(e.target.value)}
              />
            </label>
            {delError && (
              <p className="text-rose" role="alert">
                {delError}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="danger-btn" disabled={!canDelete || delBusy} onClick={doDelete}>
                {delBusy ? "Удаляем…" : "Удалить навсегда"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => { setDelOpen(false); setConfirmText(""); setDelError(""); }}>
                Оставить аккаунт
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
