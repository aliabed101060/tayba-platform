"use client";

import { useEffect, useState } from "react";
import { Filter, TrendingUp, Users } from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";
import { Quiz, QuizSubmission } from "@/types";

interface EnrichedSubmission extends QuizSubmission {
  quizTitle: string;
  quizSubject: string;
}

export default function ResultsPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string>("");
  const [submissions, setSubmissions] = useState<EnrichedSubmission[]>([]);
  const [stats, setStats] = useState({ count: 0, averagePercentage: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/quizzes")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.quizzes) setQuizzes(d.quizzes);
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    const url = selectedQuizId
      ? `/api/submissions?quizId=${encodeURIComponent(selectedQuizId)}`
      : "/api/submissions";
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setSubmissions(d.submissions || []);
          setStats(d.stats || { count: 0, averagePercentage: 0 });
        }
      })
      .finally(() => setLoading(false));
  }, [selectedQuizId]);

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-12">
      <SchoolHeader
        title="نتائج الطلاب"
        subtitle="متابعة درجات وتقييمات الطلاب في الاختبارات"
        backHref="/"
      />

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* تصفية حسب الاختبار */}
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <label className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#0D4A2E]">
            <Filter className="h-4 w-4 text-[#C59B38]" />
            <span>تصفية النتائج حسب الاختبار</span>
          </label>
          <select
            value={selectedQuizId}
            onChange={(e) => setSelectedQuizId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-[#0D4A2E]"
          >
            <option value="">جميع الاختبارات ({quizzes.length})</option>
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title} — {q.subject} ({q.grade})
              </option>
            ))}
          </select>
        </section>

        {/* العدادات الديناميكية */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-[#0D4A2E]">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                عدد الطلاب المشاركين
              </p>
              <p className="text-2xl font-extrabold text-[#0D4A2E]">
                {stats.count}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-[#8A6719]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                متوسط الدرجات
              </p>
              <p className="text-2xl font-extrabold text-[#0D4A2E]">
                {stats.averagePercentage}%
              </p>
            </div>
          </div>
        </section>

        {/* جدول النتائج */}
        <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm font-semibold text-slate-500">
              جاري تحميل النتائج...
            </div>
          ) : submissions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              لا توجد مشاركات طلاب مسجلة لهذا الاختبار حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0D4A2E] text-white">
                  <tr>
                    <th className="px-4 py-3 font-bold">اسم الطالب</th>
                    <th className="px-4 py-3 font-bold">الصف</th>
                    <th className="px-4 py-3 font-bold">الاختبار</th>
                    <th className="px-4 py-3 font-bold">العلامة</th>
                    <th className="px-4 py-3 font-bold">النسبة</th>
                    <th className="px-4 py-3 font-bold">التقييم</th>
                    <th className="px-4 py-3 font-bold">التاريخ والوقت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.map((s) => (
                    <tr key={s.id} className="hover:bg-emerald-50/40">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {s.student_name}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{s.student_grade}</td>
                      <td className="px-4 py-3 text-slate-700">{s.quizTitle}</td>
                      <td className="px-4 py-3 font-extrabold text-[#0D4A2E]">
                        {s.score} / {s.total_questions}
                      </td>
                      <td className="px-4 py-3 font-bold">{s.percentage}%</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                          {s.evaluation}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500" dir="ltr">
                        {new Date(s.submitted_at).toLocaleString("ar-EG")}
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
