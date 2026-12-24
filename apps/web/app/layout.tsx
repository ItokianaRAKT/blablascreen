import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AppHeader } from "../src/components/AppHeader";
import { CloudSync } from "../src/components/CloudSync";
import { LiveProvider } from "../src/components/live/LiveProvider";
import { ServiceWorker } from "../src/components/ServiceWorker";
import { SwipeArea } from "../src/components/SwipeArea";
import { APPLY_TEXT_SIZE } from "../src/lib/text-size-script";
import "./globals.css";

const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: { default: "BlaBlaScreen", template: "%s · BlaBlaScreen" },
  description: "Sous-titres et prise de parole pour les personnes sourdes et malentendantes",
  appleWebApp: { capable: true, title: "BlaBlaScreen" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf8f5",
  // Keeps the bottom dock above the on-screen keyboard.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${grotesk.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPLY_TEXT_SIZE }} />
      </head>
      <body>
        <CloudSync />
        <ServiceWorker />
        <LiveProvider>
          <div className="group/app mx-auto flex h-dvh max-w-md flex-col overflow-hidden border-ink sm:border-x-2">
            <AppHeader />
            <SwipeArea>{children}</SwipeArea>
          </div>
        </LiveProvider>
      </body>
    </html>
  );
}
