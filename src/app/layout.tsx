import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import { ChoreQuestProvider } from "@/context/ChoreQuestContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChoreQuest — Household RPG & Task Manager",
  description:
    "Turn household chores into a cooperative RPG adventure with XP, Gold, streaks, boss battles, and rewards.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ChoreQuest",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#16a34a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased font-sans">
        <ChoreQuestProvider>
          <AppShell>{children}</AppShell>
        </ChoreQuestProvider>
      </body>
    </html>
  );
}
