import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Geist, Inter } from "next/font/google";
import "./globals.css";
import { company } from "@/config/app";
import { PageMotion } from "@/components/layout/page-motion";
import { Tracking } from "@/components/layout/tracking";
import { siteUrl } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "There's a Better Way to Approach Day Trading for Faith-Driven Individuals | Wealthy Visions Academy",
    template: `%s | ${company.name}`,
  },
  description:
    "Discover the three pillars of becoming a disciplined, independent trader through a structured, faith-centered approach.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "There's a Better Way to Approach Day Trading for Faith-Driven Individuals",
    description:
      "Discover the three pillars of becoming a disciplined, independent trader through a structured, faith-centered approach.",
    url: "/",
    siteName: company.name,
    type: "website",
    images: [{ url: "/images/share.jpg", width: 1200, height: 630, alt: company.name }],
  },
  twitter: { card: "summary_large_image", images: ["/images/share.jpg"] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${geist.variable}`}>
      <body>
        <PageMotion />
        <a href="#main" className="skip">
          Skip to content
        </a>
        {children}
        <Suspense fallback={null}>
          <Tracking />
        </Suspense>
      </body>
    </html>
  );
}
