import type { Metadata } from "next";
import Image from "next/image";
import "./globals.css";
import BottomNav, { TopNav } from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "SafeCheck — Check it before you buy it",
  description:
    "All-in-one product & ingredient safety solution app helping Nigerian shoppers check NAFDAC registration, expiry dates, and ingredient allergies in seconds.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="overflow-x-hidden">
      <body className="min-h-screen flex flex-col bg-[#F5F6F3] text-gray-900 pb-20 md:pb-0 overflow-x-hidden">
        <TopNav />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {children}
        </main>
        <footer className="hidden md:block border-t border-gray-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.svg"
                alt="SafeCheck"
                width={150}
                height={40}
                unoptimized
                className="h-7 w-auto"
              />
              <span className="text-gray-500">
                — First-line product &amp; ingredient screening tool for Nigerian shoppers.
              </span>
            </div>
            <div className="flex items-center gap-5">
              <a
                href="https://greenbook.nafdac.gov.ng/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#106B37] hover:underline font-medium"
              >
                NAFDAC Greenbook
              </a>
              <a
                href="https://son.gov.ng/mancapservice/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#106B37] hover:underline font-medium"
              >
                SON MANCAP
              </a>
              <a
                href="https://greenbook.nafdac.gov.ng/report/sf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#106B37] hover:underline font-medium"
              >
                Report Fake Product
              </a>
            </div>
          </div>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
