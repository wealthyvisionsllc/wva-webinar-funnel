import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Inter } from "next/font/google";
import "./globals.css";
import { company } from "@/config/app";
import { PageMotion } from "@/components/layout/page-motion";
import { siteUrl } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "A Structured Approach to Day Trading for Adults With Real Responsibilities | Wealthy Visions Academy",
    template: `%s | ${company.name}`,
  },
  description:
    "Discover the three pillars of becoming a disciplined, independent trader through a structured, faith-centered approach.",
  openGraph: {
    title: "A Structured Approach to Day Trading for Adults With Real Responsibilities",
    description:
      "Discover the three pillars of becoming a disciplined, independent trader through a structured, faith-centered approach.",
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
      </body>
    </html>
  );
}
