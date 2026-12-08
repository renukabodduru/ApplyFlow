import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "ApplyFlow — Intelligent Job Application Management",
  description:
    "Centralized job search workspace for students, fresh graduates, and professionals. Track applications, follow-ups, resume versions, and pipeline analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-[#FAF9F7] text-zinc-900 font-sans antialiased selection:bg-orange-100 selection:text-orange-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
