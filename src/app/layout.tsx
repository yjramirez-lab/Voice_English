import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ['sans-serif'],
});

export const metadata: Metadata = {
  title: "Fluidez Profesional | AI-Driven Immersion",
  description: "Executive-level English fluency through AI-powered simulation.",
};

import { VoiceProvider } from "@/hooks/useVoice";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Material Symbols — required for all icons in the app */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
          rel="stylesheet"
        />
      </head>
      <body className={`${inter.className} antialiased`}>
        <VoiceProvider>
          <Shell>
            {children}
          </Shell>
        </VoiceProvider>
      </body>
    </html>
  );
}
