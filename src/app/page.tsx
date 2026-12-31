"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  FilePlus2,
  KeyRound,
  Lock,
  TrendingUp,
  Trophy,
  Users,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";

interface DashboardStats {
  totalQuizzes: number;
  publishedQuizzes: number;
  totalParticipations: number;
  avgPercentage: number;
}

export default function HomePage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [passcode, setPasscode] = useState("");
  const [username, setUsername] = useState("");
  const [showUsername, setShowUsername] = useState(false);
  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalQuizzes: 0,
    publishedQuizzes: 0,
    totalParticipations: 0,
    avgPercentage: 0,
  });

  async function loadSessionAndStats() {
    setChecking(true);
    try {
      const res = await fetch("/api/auth/login");
      if (res.ok) {
        const data = await res.json();
        setAuthenticated(true);
        setTeacherName(data.teacher?.displayName || "المعلم");
        const statsRes = await fetch("/api/dashboard/stats");
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
      } else {
        setAuthenticated(false);
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    loadSessionAndStats();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode,
          username: showUsername ? username : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "رمز المرور غير صحيح");
      } else {
        setPasscode("");
        await loadSessionAndStats();
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setAuthenticated(false);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0]">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/logo.jpg"
            alt="شعار المدرسة"
            className="h-20 w-20 animate-pulse rounded-full border-4 border-[#C59B38] object-cover"
          />
          <p className="text-sm font-semibold text-[#0D4A2E]">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#0D4A2E] via-[#125637] to-[#093520] px-4 py-8">
        <div className="w-full max-w-md rounded-3xl border border-[#C59B38]/40 bg-[#FAF7F0] p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src="/logo.jpg"
              alt="شعار مدرسة طيبة المدائن"
              className="mb-4 h-24 w-24 rounded-full border-4 border-[#C59B38] bg-white object-cover shadow-lg"
            />
            <h1 className="text-xl font-extrabold text-[#0D4A2E] sm:text-2xl">
              منصة الاختبارات
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#8A6719]">
              مدرسة طيبة المدائن الشرعية التعليمية الخاصة
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-[#0D4A2E]">
              <Lock className="h-3.5 w-3.5" />
              بوابة دخول المعلم
            </span>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {showUsername && (
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-emerald-950">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="مثال: admin"
                  className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#0D4A2E] focus:ring-2 focus:ring-[#0D4A2E]/20"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-emerald-950">
                رمز مرور المعلم
              </label>
              <div className="relative">
                <KeyRound className="absolute right-3.5 top-3.5 h-5 w-5 text-emerald-700/60" />
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="أدخل رمز المرور..."
                  className="w-full rounded-xl border border-emerald-200 bg-white py-3 pr-11 pl-4 text-base tracking-widest outline-none transition focus:border-[#0D4A2E] focus:ring-2 focus:ring-[#0D4A2E]/20"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-center text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-[#0D4A2E] py-3.5 text-base font-bold text-white shadow-md transition hover:bg-[#145A32] active:scale-[0.99] disabled:opacity-60"
            >
              {loggingIn ? "جاري التحقق..." : "دخول إلى لوحة التحكم"}
            </button>

            <button
              type="button"
              onClick={() => setShowUsername(!showUsername)}
              className="flex w-full items-center justify-center gap-1 text-xs font-medium text-emerald-800/70 hover:text-emerald-900"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${showUsername ? "rotate-180" : ""}`}
              />
              <span>{showUsername ? "إخفاء اسم المستخدم" : "تسجيل الدخول باسم مستخدم محدد"}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <SchoolHeader
        title="لوحة تحكم المعلم"
        subtitle="منصة الاختبارات — مدرسة طيبة المدائن الشرعية التعليمية الخاصة"
        showSettings
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        {/* رسالة ترحيب */}
        <div className="mb-6 rounded-2xl border border-[#C59B38]/30 bg-gradient-to-l from-[#0D4A2E] to-[#145A32] p-5 text-white shadow-md">
          <p className="text-xs font-medium text-amber-200">أهلاً بك، {teacherName}</p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">
            اختر القسم الذي تريد العمل عليه
          </h2>
          <p className="mt-1 text-sm text-emerald-100/90">
            يمكنك إنشاء اختبارات ذكية من ملفات التحضير PDF، أو إدارة مكتبة القصص التفاعلية للطلاب.
          </p>
        </div>

        {/* الأزرار الأربعة الرئيسية */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/teacher/quizzes/new"
            className="group flex items-center gap-4 rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0D4A2E] hover:shadow-md"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-[#0D4A2E] transition group-hover:bg-[#0D4A2E] group-hover:text-white">
              <FilePlus2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                إنشاء اختبار جديد
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                ارفع ملف التحضير PDF واستخرج الأسئلة بالذكاء الاصطناعي وشارك الرابط للطلاب
              </p>
            </div>
          </Link>

          <Link
            href="/teacher/quizzes"
            className="group flex items-center gap-4 rounded-2xl border-2 border-amber-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#C59B38] hover:shadow-md"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-[#8A6719] transition group-hover:bg-[#C59B38] group-hover:text-white">
              <ClipboardList className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                الاختبارات السابقة
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                معاينة الاختبارات المنشورة والمسودات، تعديلها، إيقاف النشر، ونسخ رابط الواتساب
              </p>
            </div>
          </Link>

          <Link
            href="/teacher/results"
            className="group flex items-center gap-4 rounded-2xl border-2 border-sky-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-600 hover:shadow-md"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-800 transition group-hover:bg-sky-700 group-hover:text-white">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                نتائج الطلاب
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                عرض درجات الطلاب وتقييماتهم وتصفية النتائج حسب كل اختبار
              </p>
            </div>
          </Link>

          <Link
            href="/teacher/stories"
            className="group flex items-center gap-4 rounded-2xl border-2 border-purple-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-purple-600 hover:shadow-md"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-purple-100 text-purple-800 transition group-hover:bg-purple-700 group-hover:text-white">
              <BookOpen className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                مكتبة القراءة والاستماع
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                توليد قصص مشكّلة بالحركات بالصور والصوت المتزامن لعلاج ضعف القراءة
              </p>
            </div>
          </Link>
        </div>

        {/* عدادات الإحصائيات بالأسفل */}
        <section className="mt-8">
          <h3 className="mb-3 text-sm font-bold text-emerald-950/80">
            إحصائيات المنصة العامة
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-4 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-[#0D4A2E]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  عدد الاختبارات المنفذة
                </p>
                <p className="text-2xl font-extrabold text-[#0D4A2E]">
                  {stats.totalQuizzes}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-[#8A6719]">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  عدد مشاركات الطلاب
                </p>
                <p className="text-2xl font-extrabold text-[#0D4A2E]">
                  {stats.totalParticipations}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-sky-200/80 bg-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  متوسط علامات الطلاب
                </p>
                <p className="text-2xl font-extrabold text-[#0D4A2E]">
                  {stats.avgPercentage}%
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
