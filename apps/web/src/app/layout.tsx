import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CREATIVE — Imagine. Create. Transform. Publish.",
  description:
    "Plataforma independente de criação digital com inteligência artificial.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
