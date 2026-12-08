import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { FlashProvider } from "@/context/flash-context";
import { Navbar } from "@/components/layout/navbar";
import { Footer, LiveChaosControlBar, ToastStack } from "@/components/layout/toast-and-dock";
import { ConfettiCelebration } from "@/components/layout/confetti-celebration";
import { HuntFlowModal } from "@/components/hunting/hunt-flow-modal";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin", "vietnamese"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin", "vietnamese"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: {
    default: "FlashStage — Săn Vé Concert & Siêu Flash Sale Chịu Tải Cao (15K RPS)",
    template: "%s · FlashStage",
  },
  description:
    "Nền tảng săn vé sự kiện âm nhạc & Flash Sale chịu tải cao ứng dụng Redis Lua Script Atomic, RabbitMQ, Phòng chờ ảo Leaky Bucket & Zero Overselling.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrains.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col">
        <FlashProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <HuntFlowModal />
          <ConfettiCelebration />
          <ToastStack />
          <LiveChaosControlBar />
        </FlashProvider>
      </body>
    </html>
  );
}
