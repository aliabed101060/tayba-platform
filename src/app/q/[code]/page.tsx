"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { GRADES, Quiz, QuizSubmission } from "@/types";

const POSITIVE_PHRASES = [
  "أحسنت يا بطل! إجابة صحيحة 🌟🎉",
  "ممتاز! بارك الله فيك وفي علمك 🏆✨",
  "رائع جداً! استمر على هذا التميز 👏🌟",
  "إجابة موفقة! أنت طالب مجتهد 🌿💫",
];

const ENCOURAGING_PHRASES = [
  "لا بأس! كل محاولة تقرّبك من التفوق 💪📖",
  "محاولة جيدة، تعلّم من الصواب وواصل التقدم 🌱✨",
  "لا تحزن، بالمحاولة والتكرار نصل للنجاح 📚🌟",
];

export default function StudentQuizPage() {
  const params = useParams<{ code: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [studentName, setStudentName] = useState("");
  const [studentGrade, setStudentGrade] = useState<string>(GRADES[2]);
  const [started, setStarted] = useState(false);

  // الاختيار المؤقت قبل الاعتماد لكل سؤال
  const [draftChoices, setDraftChoices] = useState<Record<string, number>>({});
  // الإجابات المعتمدة لكل سؤال
  const [confirmedAnswers, setConfirmedAnswers] = useState<
    Record<string, number>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<QuizSubmission | null>(null);

  useEffect(() => {
    fetch(`/api/public/quiz/${params.code}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "الاختبار غير متاح");
        return d.quiz as Quiz;
      })
      .then((q) => setQuiz(q))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.code]);

  function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!studentName.trim()) return;
    setStarted(true);
  }

  function handleConfirmQuestion(questionId: string) {
    if (draftChoices[questionId] === undefined) return;
    setConfirmedAnswers((prev) => ({
      ...prev,
      [questionId]: draftChoices[questionId],
    }));
  }

  async function handleSubmitAll() {
    if (!quiz) return;
    setSubmitting(true);
    try {
      const answers = quiz.questions.map((q) => ({
        questionId: q.id,
        selectedIndex: confirmedAnswers[q.id] ?? -1,
      }));
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareCode: quiz.share_code,
          studentName: studentName.trim(),
          studentGrade,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر تسليم النتيجة");
      } else {
        setSubmission(data.submission);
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
          <p className="text-sm font-bold text-[#0D4A2E]">جاري تحميل الاختبار...</p>
        </div>
      </div>
    );
  }

  if (error || !quiz) {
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
            {error || "هذا الاختبار غير متاح حالياً."}
          </p>
        </div>
      </div>
    );
  }

  const allAnswered =
    quiz.questions.length > 0 &&
    quiz.questions.every((q) => confirmedAnswers[q.id] !== undefined);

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
            <h1 className="text-base font-extrabold sm:text-lg">{quiz.title}</h1>
            <p className="text-xs text-amber-200">
              مدرسة طيبة المدائن الشرعية التعليمية الخاصة • {quiz.subject} •{" "}
              {quiz.grade}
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
              <Sparkles className="mx-auto mb-2 h-8 w-8 text-[#C59B38]" />
              <h2 className="text-xl font-extrabold text-[#0D4A2E]">
                مرحباً بك يا طالبنا المميز!
              </h2>
              {quiz.description && (
                <p className="mt-2 text-sm text-slate-600">{quiz.description}</p>
              )}
              <p className="mt-1 text-xs font-semibold text-emerald-700">
                عدد الأسئلة: {quiz.questions.length} • بدون وقت محدد
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  اكتب اسمك الثلاثي *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="مثال: أحمد محمد علي"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm outline-none focus:border-[#0D4A2E] focus:ring-2 focus:ring-[#0D4A2E]/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  اختر صفك الدراسي *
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
                ابدأ الاختبار الآن
              </button>
            </div>
          </form>
        ) : submission ? (
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-[#C59B38] bg-white p-7 text-center shadow-lg">
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-[#C59B38]">
              <Trophy className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0D4A2E]">
              تم تسليم نتيجتك للمعلم بنجاح!
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              {studentName} — {studentGrade}
            </p>

            <div className="my-6 grid grid-cols-3 gap-3 rounded-2xl bg-[#FAF7F0] p-4">
              <div>
                <p className="text-xs text-slate-500">العلامة</p>
                <p className="text-xl font-extrabold text-[#0D4A2E]">
                  {submission.score} / {submission.total_questions}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">النسبة</p>
                <p className="text-xl font-extrabold text-[#8A6719]">
                  {submission.percentage}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">التقييم</p>
                <p className="text-sm font-extrabold text-emerald-700">
                  {submission.evaluation}
                </p>
              </div>
            </div>

            <p className="text-xs font-semibold text-slate-500">
              بارك الله فيك، مع تمنياتنا لك بدوام التفوق والنجاح 🌿
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm shadow-sm">
              <span className="font-bold text-[#0D4A2E]">
                الطالب: {studentName} ({studentGrade})
              </span>
              <span className="font-bold text-[#8A6719]">
                أجبت عن {Object.keys(confirmedAnswers).length} من{" "}
                {quiz.questions.length}
              </span>
            </div>

            {quiz.questions.map((q, idx) => {
              const confirmedIdx = confirmedAnswers[q.id];
              const isConfirmed = confirmedIdx !== undefined;
              const isCorrect = isConfirmed && confirmedIdx === q.correctIndex;
              const selectedDraft = draftChoices[q.id];

              return (
                <div
                  key={q.id}
                  className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-extrabold text-[#0D4A2E]">
                      السؤال {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      {q.type === "tf" ? "صح أو خطأ" : "اختيار من متعدد"}
                    </span>
                  </div>

                  <p className="text-base font-extrabold leading-relaxed text-slate-900 sm:text-lg">
                    {q.text}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {q.options.map((opt, optIdx) => {
                      let btnStyle =
                        "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-[#0D4A2E]";
                      if (!isConfirmed && selectedDraft === optIdx) {
                        btnStyle =
                          "border-[#0D4A2E] bg-emerald-50 font-bold text-[#0D4A2E] ring-2 ring-[#0D4A2E]/20";
                      } else if (isConfirmed) {
                        if (optIdx === q.correctIndex) {
                          btnStyle =
                            "border-emerald-500 bg-emerald-50 font-bold text-emerald-900";
                        } else if (optIdx === confirmedIdx) {
                          btnStyle =
                            "border-red-400 bg-red-50 font-bold text-red-800";
                        } else {
                          btnStyle = "border-slate-200 bg-slate-50 text-slate-400";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isConfirmed}
                          onClick={() =>
                            setDraftChoices((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-right text-sm transition sm:text-base ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {isConfirmed && optIdx === q.correctIndex && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          )}
                          {isConfirmed &&
                            optIdx === confirmedIdx &&
                            optIdx !== q.correctIndex && (
                              <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {!isConfirmed ? (
                    <button
                      type="button"
                      disabled={selectedDraft === undefined}
                      onClick={() => handleConfirmQuestion(q.id)}
                      className="mt-4 w-full rounded-xl bg-[#0D4A2E] py-2.5 text-sm font-bold text-white transition hover:bg-[#145A32] disabled:opacity-40 sm:w-auto sm:px-6"
                    >
                      اعتماد الإجابة
                    </button>
                  ) : isCorrect ? (
                    <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-900">
                      {POSITIVE_PHRASES[idx % POSITIVE_PHRASES.length]}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-bold text-amber-950">
                      <p>{ENCOURAGING_PHRASES[idx % ENCOURAGING_PHRASES.length]}</p>
                      <p className="mt-1 text-emerald-800">
                        الصواب هو: {q.options[q.correctIndex]} ✓
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {allAnswered && (
              <div className="rounded-3xl border-2 border-[#C59B38] bg-white p-6 text-center shadow-md">
                <p className="mb-3 text-base font-extrabold text-[#0D4A2E]">
                  أكملت جميع الأسئلة! اضغط الآن لتسليم نتيجتك للمعلم 🎉
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitAll}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] py-3.5 text-base font-bold text-white shadow-md hover:bg-[#145A32] disabled:opacity-60 sm:w-auto sm:px-10"
                >
                  <Send className="h-5 w-5" />
                  <span>
                    {submitting ? "جاري التسليم..." : "تسليم النتيجة للمعلم"}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
