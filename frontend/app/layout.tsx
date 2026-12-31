import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "دفترک | فروشگاه لوازم‌التحریر",
  description: "فروشگاه آنلاین لوازم‌التحریر دفترک",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
