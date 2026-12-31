"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Edit,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";
import { Story } from "@/types";

export default function SavedStoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  async function loadStories() {
    setLoading(true);
    try {
      const res = await fetch("/api/stories");
      if (res.ok) {
        const d = await res.json();
        setStories(d.stories || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStories();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  async function handleToggleStatus(story: Story) {
    const next = story.status === "published" ? "stopped" : "published";
    const res = await fetch(`/api/stories/${story.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      showToast(
        next === "published"
          ? "تم نشر القصة وإعادة تفعيل رابطها!"
          : "تم إلغاء نشر القصة."
      );
      loadStories();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("هل تريد حذف هذه القصة نهائياً؟")) return;
    const res = await fetch(`/api/stories/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("تم حذف القصة بنجاح.");
      loadStories();
    }
  }

  function handleWhatsapp(story: Story) {
    const url = `${window.location.origin}/s/${story.share_code}`;
    const msg = `السلام عليكم طلابنا الأعزاء 📖\nندعوكم لقراءة والاستماع إلى قصة: *${story.title}*\nالتصنيف: ${story.category} | ${story.target_grade}\nاضغط على الرابط التالي:\n${url}\n\nمدرسة طيبة المدائن الشرعية التعليمية الخاصة 🌿`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  function handleCopy(story: Story) {
    const url = `${window.location.origin}/s/${story.share_code}`;
    navigator.clipboard.writeText(url);
    showToast("تم نسخ رابط القصة!");
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-12">
      <SchoolHeader
        title="القصص المحفوظة"
        subtitle="إدارة مكتبة القصص التعليمية"
        backHref="/teacher/stories"
        backLabel="العودة للمكتبة"
      />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#0D4A2E]">
            القصص المحفوظة ({stories.length})
          </h2>
          <Link
            href="/teacher/stories/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>إنشاء قصة جديدة</span>
          </Link>
        </div>

        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-bold text-emerald-900">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">
            جاري تحميل القصص...
          </div>
        ) : stories.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            لا توجد قصص محفوظة بعد.
          </div>
        ) : (
          <div className="space-y-4">
            {stories.map((story) => (
              <div
                key={story.id}
                className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-story text-xl font-bold text-[#0D4A2E]">
                    {story.title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      story.status === "published"
                        ? "bg-emerald-100 text-emerald-800"
                        : story.status === "stopped"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {story.status === "published"
                      ? "منشورة"
                      : story.status === "stopped"
                      ? "ملغى نشرها"
                      : "مسودة"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  التصنيف: <strong>{story.category}</strong> •{" "}
                  {story.target_grade} • عدد الفقرات:{" "}
                  <strong>{story.paragraphs?.length || 0}</strong>{" "}
                  {story.audio_url ? "• 🔊 بالصوت المتزامن" : ""}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/teacher/stories/${story.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>تعديل</span>
                  </Link>

                  <button
                    onClick={() => handleToggleStatus(story)}
                    className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-800"
                  >
                    {story.status === "published" ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>إلغاء النشر</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>نشر للطلاب</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleCopy(story)}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ الرابط</span>
                  </button>

                  <button
                    onClick={() => handleWhatsapp(story)}
                    className="inline-flex items-center gap-1 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>مشاركة واتساب</span>
                  </button>

                  <button
                    onClick={() => handleDelete(story.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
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
    </div>
  );
}
