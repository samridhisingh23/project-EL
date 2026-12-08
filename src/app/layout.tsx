import type { Metadata, Viewport } from "next";
import { Fraunces, DM_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Header, { HeaderFallback } from "@/components/Header";

const heading = Fraunces({ variable: "--font-heading", subsets: ["latin"] });
const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Project EL — help an injured animal",
  description:
    "Report an injured animal in New Delhi, get it to a nearby rescue team, and follow the case until it is closed.",
};

export const viewport: Viewport = {
  themeColor: "#fbf6ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<HeaderFallback />}>
          <Header />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line px-5 py-6 text-center text-sm text-muted">
          Project EL is an open-source prototype, not yet a verified emergency service.
        </footer>
      </body>
    </html>
  );
}
