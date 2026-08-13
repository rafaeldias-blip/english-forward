import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import "../styles/dashboard.css";
import "../styles/pages.css";
import "../styles/brand.css";

export const metadata: Metadata = {
  title: "English Forward",
  description: "Imersão em inglês, carreira e preparação para EF SET e TOEIC."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
