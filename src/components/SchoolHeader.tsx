"use client";

import Link from "next/link";
import { ArrowRight, LogOut, Settings } from "lucide-react";

interface SchoolHeaderProps {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  onLogout?: () => void;
  showSettings?: boolean;
}

export default function SchoolHeader({
  title = "منصة الاختبارات",
  subtitle = "مدرسة طيبة المدائن الشرعية التعليمية الخاصة",
  backHref,
  backLabel = "العودة للوحة التحكم",
  onLogout,
  showSettings = false,
}: SchoolHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-amber-500/30 bg-[#0D4A2E] text-white shadow-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src="/logo.jpg"
            alt="شعار مدرسة طيبة المدائن"
            className="h-12 w-12 rounded-full border-2 border-[#C59B38] bg-white object-cover shadow-sm"
          />
          <div>
            <h1 className="text-base font-bold leading-tight sm:text-lg">
              {title}
            </h1>
            <p className="text-xs text-amber-200/90 sm:text-sm">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
            >
              <ArrowRight className="h-4 w-4" />
              <span>{backLabel}</span>
            </Link>
          )}
          {showSettings && (
            <Link
              href="/teacher/settings"
              title="إعدادات الذكاء الاصطناعي"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-white/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-white/20"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">الإعدادات</span>
            </Link>
          )}
          {onLogout && (
            <button
              onClick={onLogout}
              title="تسجيل الخروج"
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-300/30 bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-100 transition hover:bg-red-500/30"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
