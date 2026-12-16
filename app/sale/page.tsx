import type { Metadata } from "next";
import SalePage from "@/components/SalePage";

export const metadata: Metadata = {
  title: "Money Wise — полный доступ за 299 ₽",
  description:
    "Мини-приложение для порядка в деньгах: план бюджета, долги, подушка, 27 уроков и 7 золотых правил. Разовая оплата 299 ₽ — и ссылка на бота.",
  openGraph: {
    title: "Money Wise — полный доступ за 299 ₽",
    description:
      "План бюджета, закрытие долгов, подушка безопасности и мечты — всё в одном приложении. Разовая оплата, без подписки.",
    images: ["/sale-hero.jpg"],
    type: "website",
  },
};

export default function Page() {
  return <SalePage />;
}
