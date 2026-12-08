import type { Metadata, Viewport } from "next";
import { FlashProvider } from "@/context/flash-context";
import { Navbar } from "@/components/layout/navbar";
import { Footer, LiveChaosControlBar, ToastStack } from "@/components/layout/toast-and-dock";
<<<<<<< HEAD
import { HuntFlowModal } from "@/features/hunting/hunt-flow-modal";
=======
import { ConfettiCelebration } from "@/components/layout/confetti-celebration";
import { HuntFlowModal } from "@/components/hunting/hunt-flow-modal";
>>>>>>> origin/main
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FlashStage — Vé sự kiện và ưu đãi",
    template: "%s · FlashStage",
  },
  description:
    "Khám phá concert, đặt vé sự kiện và theo dõi ưu đãi trên FlashStage.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className="antialiased"
    >
      <body className="flex flex-col">
        <FlashProvider>
          <Navbar />
          <main className="min-w-0 flex-1">{children}</main>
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
