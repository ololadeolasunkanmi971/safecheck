"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getCachedUser,
  SAFECHECK_DATA_EVENT,
  syncWithDatabase,
  type AuthUser,
} from "@/lib/storage";

export const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1h3a1 1 0 001-1V10" />
      </svg>
    ),
  },
  {
    href: "/scan",
    label: "Product Check",
    shortLabel: "Product",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 7V5a1 1 0 011-1h2M20 7V5a1 1 0 00-1-1h-2M4 17v2a1 1 0 001 1h2M20 17v2a1 1 0 01-1 1h-2M9 12h6" />
      </svg>
    ),
  },
  {
    href: "/ingredients",
    label: "Ingredient Check",
    shortLabel: "Ingredients",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    href: "/history",
    label: "History",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Allergy Profile",
    shortLabel: "Allergies",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
];

export function TopNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getCachedUser());
    syncWithDatabase().then((u) => {
      setUser(u);
    });

    const onUpdate = () => {
      setUser(getCachedUser());
    };
    window.addEventListener(SAFECHECK_DATA_EVENT, onUpdate);
    return () => window.removeEventListener(SAFECHECK_DATA_EVENT, onUpdate);
  }, []);

  return (
    <header className="bg-[#EEF0EB]/95 backdrop-blur-md text-gray-900 sticky top-0 z-40 border-b border-black/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Brand Emblem — Full SafeCheck shield + wordmark */}
        <Link href="/" className="flex flex-col items-start justify-center leading-none shrink-0 group">
          <Image
            src="/logo.svg"
            alt="SafeCheck"
            width={195}
            height={52}
            priority
            unoptimized
            className="h-9 sm:h-11 w-auto"
          />
          <span className="text-[10px] sm:text-[11px] font-medium text-gray-500 mt-0.5 pl-1">
            Check it before you buy it
          </span>
        </Link>

        {/* Desktop & Tablet Horizontal Navigation */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-7">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 text-xs lg:text-sm whitespace-nowrap transition ${
                  active
                    ? "text-[#106B37] font-semibold"
                    : "text-gray-600 font-medium hover:text-[#106B37]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span className="absolute left-0 right-0 -bottom-1 h-0.5 bg-[#106B37] rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Account Pill & Verify CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/auth"
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
              user
                ? "bg-white border-[#106B37]/30 text-[#106B37] hover:bg-[#E2F3E9]"
                : "bg-white border-gray-300 text-gray-700 hover:border-[#106B37] hover:text-[#106B37]"
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#E2F3E9] text-[#106B37] flex items-center justify-center text-[11px] font-black">
              {user ? user.name.slice(0, 1).toUpperCase() : "👤"}
            </span>
            <span className="max-w-[90px] truncate">
              {user ? user.name : "Sign In"}
            </span>
          </Link>

          <Link
            href="/scan"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#106B37] hover:bg-[#0B5129] text-white text-xs sm:text-sm font-semibold shadow-sm transition whitespace-nowrap"
          >
            <span>Verify Product</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg">
      <div className="flex justify-around items-center h-16 px-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 py-1.5 text-xs font-medium transition-colors ${
                active ? "text-[#106B37] font-semibold" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <div
                className={`p-1.5 rounded-full ${
                  active ? "bg-[#E2F3E9] text-[#106B37]" : ""
                }`}
              >
                {item.icon}
              </div>
              <span className="mt-0.5">{item.shortLabel ?? item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
