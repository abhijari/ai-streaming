import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Streaming Chat",
  description: "Production-ready AI streaming chat boilerplate",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
