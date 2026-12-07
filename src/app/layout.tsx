import type { Metadata } from "next";
import "./globals.css";
import { FactoryPulseProvider } from "@/context/FactoryPulseContext";
import { AppShell } from "@/components/AppShell";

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
      <body className="antialiased">
        <FactoryPulseProvider>
          <AppShell>{children}</AppShell>
        </FactoryPulseProvider>
      </body>
    </html>
  );
}
