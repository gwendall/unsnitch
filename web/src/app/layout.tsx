import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://unsnitch.ai"),
  title: {
    default: "unsnitch - Audit and clean AI desktop bridges on your machine",
    template: "%s - unsnitch",
  },
  description:
    "Open-source, offline CLI and public registry documenting what AI desktop apps touch on your machine and how to clean them safely.",
  openGraph: {
    title: "unsnitch - Audit and clean AI desktop bridges on your machine",
    description:
      "Open-source, offline CLI and public registry documenting what AI desktop apps touch on your machine and how to clean them safely.",
    url: "https://unsnitch.ai",
    siteName: "unsnitch",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "unsnitch - Audit and clean AI desktop bridges",
    description:
      "Open-source, offline CLI and public registry documenting what AI desktop apps touch on your machine.",
  },
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#fafafa] text-[#0a0a0a] text-base">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
