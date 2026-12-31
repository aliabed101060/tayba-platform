"use client";

import { useEffect, useState } from "react";
import { Award, Filter, Users } from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";
import { Story, StoryCompletion } from "@/types";

interface EnrichedCompletion extends StoryCompletion {
  storyTitle: string;
}

export default function StoryAchievementsPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState("");
  const [completions, setCompletions] = useState<EnrichedCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.stories) setStories(d.stories);
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    const url = selectedStoryId
      ? `/api/story-completions?storyId=${encodeURIComponent(selectedStoryId)}`
      : "/api/story-completions";
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.completions) setCompletions(d.completions);
      })
      .finally(() => setLoading(false));
  }, [selectedStoryId]);

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-12">
      <SchoolHeader
        title="إنجازات الطلاب في القراءة"
        subtitle="متابعة الطلاب الذين قرأوا القصص وأنجزوها"
        backHref="/teacher/stories"
        backLabel="العودة للمكتبة"
      />

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        <section className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
          <label className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#0D4A2E]">
            <Filter className="h-4 w-4 text-purple-700" />
            <span>فرز حسب القصة</span>
          </label>
          <select
            value={selectedStoryId}
            onChange={(e) => setSelectedStoryId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-[#0D4A2E]"
          >
            <option value="">جميع القصص ({stories.length})</option>
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.target_grade})
              </option>
            ))}
          </select>
        </section>

        <section className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-800">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              عدد الطلاب الذين أتموا القراءة
            </p>
            <p className="text-2xl font-extrabold text-[#0D4A2E]">
              {completions.length}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              جاري التحميل...
            </div>
          ) : completions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              لا توجد إنجازات مسجلة لهذه القصة حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0D4A2E] text-white">
                  <tr>
                    <th className="px-4 py-3 font-bold">اسم الطالب</th>
                    <th className="px-4 py-3 font-bold">الصف</th>
                    <th className="px-4 py-3 font-bold">القصة</th>
                    <th className="px-4 py-3 font-bold">الفقرات المنجزة</th>
                    <th className="px-4 py-3 font-bold">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {completions.map((c) => (
                    <tr key={c.id} className="hover:bg-purple-50/40">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <Award className="h-4 w-4 text-[#C59B38]" />
                          {c.student_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{c.student_grade}</td>
                      <td className="px-4 py-3 font-story font-bold text-[#0D4A2E]">
                        {c.storyTitle}
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">
                        {c.completed_paragraphs} / {c.total_paragraphs}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500" dir="ltr">
                        {new Date(c.submitted_at).toLocaleString("ar-EG")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
