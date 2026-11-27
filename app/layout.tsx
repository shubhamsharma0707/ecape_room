import type { Metadata, Viewport } from "next";
import {
  Anton,
  Caveat,
  Inter,
  Oswald,
  Playfair_Display,
  Special_Elite,
} from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--next-font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "900"],
  variable: "--next-font-playfair",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--next-font-caveat",
  display: "swap",
});

const specialElite = Special_Elite({
  subsets: ["latin"],
  weight: "400",
  variable: "--next-font-special-elite",
  display: "swap",
});

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--next-font-anton",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--next-font-oswald",
  display: "swap",
});

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Damru × Sannidhyam";

export const metadata: Metadata = {
  title: `${siteName} — Escape Games Pre-Registration`,
  description:
    "Pre-register your team or join an open team for Mafia (C-011) and Prison Escape (A-401) on 28 & 29 Nov 2026.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A0506",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontVars = [
    inter.variable,
    playfair.variable,
    caveat.variable,
    specialElite.variable,
    anton.variable,
    oswald.variable,
  ].join(" ");

  return (
    <html lang="en" className={`${fontVars} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0A0506] text-[#EAD8B0] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
