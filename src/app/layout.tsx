import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import MotionProvider from "@/components/MotionProvider";
import CommandMenu from "@/components/ui/CommandMenu";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://shipsafe.dev'),
  title: "ShipSafe — Passive Security Hygiene Auditor for AI-Built Web Apps",
  description: "Passive 10-second security audit for web apps built with Cursor, v0, Bolt, and modern AI tools. Outputs letter grades and copy-paste AI fix prompts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased selection:bg-white selection:text-black`}
      >
        <MotionProvider>
          {children}
          <CommandMenu />
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              className:
                'liquid-glass !rounded-2xl !border !border-white/15 !text-neutral-100 !font-mono !text-xs',
            }}
          />
        </MotionProvider>
      </body>
    </html>
  );
}
