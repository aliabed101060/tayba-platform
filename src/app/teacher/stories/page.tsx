"use client";

import Link from "next/link";
import { Award, BookPlus, Library } from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";

export default function StoriesHubPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <SchoolHeader
        title="مكتبة القراءة والاستماع"
        subtitle="علاج ضعف القراءة من خلال القصص المشكّلة والصور والصوت المتزامن"
        backHref="/"
      />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Link
            href="/teacher/stories/new"
            className="group flex flex-col items-center rounded-3xl border-2 border-emerald-200 bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:border-[#0D4A2E] hover:shadow-md"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-[#0D4A2E] transition group-hover:bg-[#0D4A2E] group-hover:text-white">
              <BookPlus className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-[#0D4A2E]">إنشاء قصة</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              تأليف قصة تربوية مشكّلة بالحركات بالذكاء الاصطناعي مع صور وصوت متزامن
            </p>
          </Link>

          <Link
            href="/teacher/stories/saved"
            className="group flex flex-col items-center rounded-3xl border-2 border-amber-200 bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:border-[#C59B38] hover:shadow-md"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-[#8A6719] transition group-hover:bg-[#C59B38] group-hover:text-white">
              <Library className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-[#0D4A2E]">
              القصص المحفوظة
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              استعراض القصص السابقة، تعديلها، إيقاف نشرها، أو مشاركتها على الواتساب
            </p>
          </Link>

          <Link
            href="/teacher/stories/achievements"
            className="group flex flex-col items-center rounded-3xl border-2 border-purple-200 bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:border-purple-600 hover:shadow-md"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-800 transition group-hover:bg-purple-700 group-hover:text-white">
              <Award className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-[#0D4A2E]">
              إنجازات الطلاب
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              متابعة أسماء الطلاب والصفوف التي أتمّت قراءة كل قصة بنجاح
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}
