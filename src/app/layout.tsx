import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { isAuthConfigured } from "@/lib/access";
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
  const content = isAuthConfigured() ? (
    <ClerkProvider dynamic>{children}</ClerkProvider>
  ) : (
    children
  );

  return (
    <html lang="pt-BR">
      <body>{content}</body>
    </html>
  );
}
