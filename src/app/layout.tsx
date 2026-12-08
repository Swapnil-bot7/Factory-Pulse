import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { FactoryPulseProvider } from "@/context/FactoryPulseContext";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "FactoryPulse · Shift Continuity & Maintenance Resolution",
  description:
    "Industrial shift handoff, machine incident history, and verified maintenance tracking (Simulated Prototype).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jetBrainsMono.variable} antialiased`}>
        <FactoryPulseProvider>
          <AppShell>{children}</AppShell>
        </FactoryPulseProvider>
      </body>
    </html>
  );
}
