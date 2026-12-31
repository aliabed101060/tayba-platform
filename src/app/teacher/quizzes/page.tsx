"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Edit,
  Eye,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";
import { Quiz } from "@/types";

export default function PastQuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewQuiz, setPreviewQuiz] = useState<Quiz | null>(null);
  const [toast, setToast] = useState("");

  async function loadQuizzes() {
    setLoading(true);
    try {
      const res = await fetch("/api/quizzes");
      if (res.ok) {
        const data = await res.json();
        setQuizzes(data.quizzes || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuizzes();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  async function handleToggleStatus(quiz: Quiz) {
    const nextStatus = quiz.status === "published" ? "stopped" : "published";
    const res = await fetch(`/api/quizzes/${quiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(
        nextStatus === "published"
          ? "تم إعادة تفعيل ونشر الرابط بنجاح!"
          : "تم إيقاف نشر الاختبار."
      );
      loadQuizzes();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا الاختبار وجميع نتائجه نهائياً؟")) {
      return;
    }
    const res = await fetch(`/api/quizzes/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("تم حذف الاختبار بنجاح.");
      loadQuizzes();
    }
  }

  function getShareUrl(code: string) {
    return `${window.location.origin}/q/${code}`;
  }

  function handleCopyLink(quiz: Quiz) {
    navigator.clipboard.writeText(getShareUrl(quiz.share_code));
    showToast("تم نسخ رابط الاختبار!");
  }

  function handleCopyWhatsapp(quiz: Quiz) {
    const url = getShareUrl(quiz.share_code);
    const msg = `السلام عليكم طلابنا الأعزاء 🌿\nندعوكم لحل اختبار: *${quiz.title}*\nالمادة: ${quiz.subject} | ${quiz.grade}\nاضغط على الرابط التالي لبدء الاختبار:\n${url}\n\nبالتوفيق والنجاح 🌟\nمدرسة طيبة المدائن الشرعية التعليمية الخاصة`;
    navigator.clipboard.writeText(msg);
    showToast("تم نسخ رسالة الواتساب جاهزة للمشاركة!");
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-12">
      <SchoolHeader
        title="الاختبارات السابقة"
        subtitle="إدارة الاختبارات المنشورة والمسودات"
        backHref="/"
      />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#0D4A2E]">
            قائمة الاختبارات ({quizzes.length})
          </h2>
          <Link
            href="/teacher/quizzes/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#145A32]"
          >
            <Plus className="h-4 w-4" />
            <span>إنشاء اختبار جديد</span>
          </Link>
        </div>

        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm font-semibold text-slate-500">
            جاري تحميل الاختبارات...
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            لم تقم بإنشاء أي اختبارات بعد.
          </div>
        ) : (
          <div className="space-y-4">
            {quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0D4A2E] sm:text-lg">
                        {quiz.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          quiz.status === "published"
                            ? "bg-emerald-100 text-emerald-800"
                            : quiz.status === "stopped"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {quiz.status === "published"
                          ? "منشور وفعّال"
                          : quiz.status === "stopped"
                          ? "متوقف النشر"
                          : "مسودة"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                      المادة: <strong className="text-slate-800">{quiz.subject}</strong>{" "}
                      • {quiz.grade} • عدد الأسئلة:{" "}
                      <strong>{quiz.questions?.length || 0}</strong> • تاريخ النشر:{" "}
                      {quiz.published_at
                        ? new Date(quiz.published_at).toLocaleDateString("ar-EG")
                        : "لم يُنشر بعد"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => setPreviewQuiz(quiz)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>معاينة الأسئلة</span>
                  </button>

                  <Link
                    href={`/teacher/quizzes/${quiz.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>تعديل</span>
                  </Link>

                  <button
                    onClick={() => handleToggleStatus(quiz)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ${
                      quiz.status === "published"
                        ? "border border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {quiz.status === "published" ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>إيقاف النشر</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>تفعيل النشر</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleCopyLink(quiz)}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ الرابط</span>
                  </button>

                  <button
                    onClick={() => handleCopyWhatsapp(quiz)}
                    className="inline-flex items-center gap-1 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800 hover:bg-green-100"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>نسخ رسالة واتساب</span>
                  </button>

                  <button
                    onClick={() => handleDelete(quiz.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {previewQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#FAF7F0] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                  {previewQuiz.title}
                </h3>
                <p className="text-xs text-slate-600">
                  {previewQuiz.subject} • {previewQuiz.grade}
                </p>
              </div>
              <button
                onClick={() => setPreviewQuiz(null)}
                className="rounded-full bg-slate-200 p-2 text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              {previewQuiz.questions.map((q, idx) => (
                <div key={q.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="font-bold text-slate-900">
                    {idx + 1}. {q.text}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3 py-2 text-sm ${
                          i === q.correctIndex
                            ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-900"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        {opt} {i === q.correctIndex ? "✓" : ""}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
