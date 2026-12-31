"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Award, BookOpen } from "lucide-react";
import { GRADES, Story } from "@/types";
import SynchronizedStoryReader from "@/components/SynchronizedStoryReader";

export default function StudentStoryPage() {
  const params = useParams<{ code: string }>();
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [studentName, setStudentName] = useState("");
  const [studentGrade, setStudentGrade] = useState<string>(GRADES[2]);
  const [started, setStarted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    fetch(`/api/public/story/${params.code}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "القصة غير متاحة");
        return d.story as Story;
      })
      .then((s) => setStory(s))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.code]);

  function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!studentName.trim()) return;
    setStarted(true);
  }

  async function handleSubmitCompletion(completedCount: number) {
    if (!story) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/story-completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareCode: story.share_code,
          studentName: studentName.trim(),
          studentGrade,
          completedParagraphs: completedCount,
        }),
      });
      if (res.ok) {
        setCompleted(true);
      } else {
        const d = await res.json();
        setError(d.error || "تعذر إرسال النتيجة");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0]">
        <div className="text-center">
          <img
            src="/logo.jpg"
            alt="شعار المدرسة"
            className="mx-auto mb-3 h-20 w-20 animate-pulse rounded-full border-4 border-[#C59B38] object-cover"
          />
          <p className="text-sm font-bold text-[#0D4A2E]">جاري تحميل القصة...</p>
        </div>
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] p-4">
        <div className="max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-md">
          <img
            src="/logo.jpg"
            alt="شعار المدرسة"
            className="mx-auto mb-4 h-20 w-20 rounded-full border-2 border-[#C59B38] object-cover"
          />
          <h1 className="text-lg font-extrabold text-red-700">تنبيه</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || "هذه القصة غير متاحة حالياً."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-14">
      <header className="border-b border-amber-500/30 bg-[#0D4A2E] px-4 py-4 text-white shadow-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <img
            src="/logo.jpg"
            alt="شعار مدرسة طيبة المدائن"
            className="h-12 w-12 rounded-full border-2 border-[#C59B38] bg-white object-cover"
          />
          <div>
            <h1 className="text-base font-extrabold sm:text-lg">
              مكتبة القراءة والاستماع
            </h1>
            <p className="text-xs text-amber-200">
              مدرسة طيبة المدائن الشرعية التعليمية الخاصة
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        {!started ? (
          <form
            onSubmit={handleStart}
            className="mx-auto max-w-lg rounded-3xl border border-[#C59B38]/40 bg-white p-6 shadow-md sm:p-8"
          >
            <div className="text-center">
              <BookOpen className="mx-auto mb-2 h-9 w-9 text-[#C59B38]" />
              <h2 className="font-story text-2xl font-bold text-[#0D4A2E]">
                {story.title}
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                {story.category} • {story.target_grade}
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  اكتب اسمك *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="مثال: سارة محمود"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  اختر صفك *
                </label>
                <select
                  value={studentGrade}
                  onChange={(e) => setStudentGrade(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-bold outline-none focus:border-[#0D4A2E]"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0D4A2E] py-3.5 text-base font-bold text-white shadow-md transition hover:bg-[#145A32]"
              >
                إرسال وبدء القصة
              </button>
            </div>
          </form>
        ) : completed ? (
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-[#C59B38] bg-white p-8 text-center shadow-lg">
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-purple-100 text-purple-700">
              <Award className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0D4A2E]">
              أحسنت يا بطل القراءة! 🌟📖
            </h2>
            <p className="mt-2 text-sm font-semibold text-slate-600">
              تم إرسال إنجازك في قراءة قصة &quot;{story.title}&quot; إلى معلمك بنجاح.
            </p>
            <p className="mt-4 text-xs text-emerald-700">
              {studentName} — {studentGrade}
            </p>
          </div>
        ) : (
          <SynchronizedStoryReader
            title={story.title}
            category={story.category}
            targetGrade={story.target_grade}
            paragraphs={story.paragraphs}
            audioUrl={story.audio_url}
            audioTimings={story.audio_timings || []}
            interactive={true}
            onSubmitCompletion={handleSubmitCompletion}
            submitting={submitting}
          />
        )}
      </main>
    </div>
  );
}
