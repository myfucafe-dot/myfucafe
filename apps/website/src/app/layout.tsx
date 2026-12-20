import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "MYFU Café",
  description: "MYFU Food and Beverage Stall, Calamba, Laguna. Coffee, bread and pastry.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {/* The header and pages read the login session, so they stream in behind Suspense. */}
        <Suspense fallback={<div className="h-14 bg-esp" aria-hidden="true" />}>
          <Header />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          <Suspense fallback={<p className="text-mute">Loading…</p>}>{children}</Suspense>
        </main>
        <footer className="border-t border-line px-4 py-6 text-center text-sm text-mute">
          MYFU Food and Beverage Stall · City of Calamba, Laguna
        </footer>
      </body>
    </html>
  );
}
