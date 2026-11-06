import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import MobileBottomNav from "@/components/mobile/MobileBottomNav";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";
import InstallPrompt from "@/components/pwa/InstallPrompt";

// Atkinson Hyperlegible: dirancang untuk low-vision readability (distinct letterforms).
const font = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"] });

// JetBrains Mono: timer countdown 15 mnt, label jam slot, tabel nominal.
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Lapabook — Booking Lapangan Olahraga",
  description:
    "Booking lapangan olahraga lebih cepat, rapi, dan mobile friendly. Futsal, badminton, padel, tenis, basket, dan minisoccer.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lapabook",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className={`${font.className} ${mono.variable} antialiased`}>
        <ServiceWorkerRegistration />
        <InstallPrompt />
        <Navbar />
        {children}
        <Footer />
        <div className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" aria-hidden={true} />
        <MobileBottomNav />
      </body>
    </html>
  );
}
