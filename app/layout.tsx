import type { Metadata } from "next";
import "./globals.css";
import BottomNav, { TopNav } from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "Safecheck — Check it before you buy it",
  description:
    "Responsive web app helping Nigerian shoppers check NAFDAC registration, expiry dates, and ingredient allergies in seconds.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#F4F7F6] text-gray-900 pb-20 md:pb-0">
        <TopNav />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {children}
        </main>
        <footer className="hidden md:block border-t border-gray-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <div>
              <strong className="text-[#0E4F4A]">Safecheck</strong> — First-line product &amp; ingredient screening tool for Nigerian shoppers.
            </div>
            <div className="flex items-center gap-4">
              <a
                href="https://greenbook.nafdac.gov.ng/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0E4F4A] hover:underline"
              >
                NAFDAC Greenbook
              </a>
              <a
                href="https://son.gov.ng/mancapservice/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0E4F4A] hover:underline"
              >
                SON MANCAP
              </a>
              <a
                href="https://greenbook.nafdac.gov.ng/report/sf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0E4F4A] hover:underline"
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
