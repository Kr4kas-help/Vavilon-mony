// Правовые документы: одни и те же ссылки для бота, сайта и экрана входа.
// Меняются без правки логики — достаточно поправить строки здесь.

export const PRIVACY_URL =
  process.env.NEXT_PUBLIC_PRIVACY_URL || "https://telegra.ph/Politika-konfidencialnosti-12-06-96";

export const TERMS_URL =
  process.env.NEXT_PUBLIC_TERMS_URL || "https://telegra.ph/Polzovatelskoe-soglashenie-12-06-64";

export const PRIVACY_LABEL = "Политика конфиденциальности";
export const TERMS_LABEL = "Пользовательское соглашение";
// Винительный падеж — для формулировки «вы принимаете …» на экране входа.
export const PRIVACY_ACC = "Политику конфиденциальности";
export const TERMS_ACC = "Пользовательское соглашение";
