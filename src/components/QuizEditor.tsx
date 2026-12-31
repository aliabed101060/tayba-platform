"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import {
  CheckCircle2,
  Copy,
  Eye,
  FileUp,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { GRADES, Quiz, QuizQuestion } from "@/types";
import SchoolHeader from "@/components/SchoolHeader";

interface QuizEditorProps {
  initialQuiz?: Quiz | null;
}

export default function QuizEditor({ initialQuiz }: QuizEditorProps) {
  const [quizId, setQuizId] = useState<string | undefined>(initialQuiz?.id);
  const [shareCode, setShareCode] = useState<string | undefined>(
    initialQuiz?.share_code
  );
  const [title, setTitle] = useState(initialQuiz?.title || "");
  const [subject, setSubject] = useState(initialQuiz?.subject || "");
  const [grade, setGrade] = useState(initialQuiz?.grade || GRADES[2]);
  const [description, setDescription] = useState(initialQuiz?.description || "");
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initialQuiz?.questions || []
  );

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [questionCount, setQuestionCount] = useState(5);
  const [extracting, setExtracting] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(
    initialQuiz?.status === "published" && initialQuiz.share_code
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/q/${initialQuiz.share_code}`
      : null
  );
  const [showPreview, setShowPreview] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState("");

  async function handleExtractWithAi() {
    setError("");
    setAiMessage("");
    if (!pdfFile) {
      setError("يرجى اختيار ملف التحضير (PDF) أولاً.");
      return;
    }
    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", pdfFile);
      formData.append("questionCount", String(questionCount));
      formData.append("subject", subject || "عامة");
      formData.append("grade", grade);
      formData.append("title", title || "اختبار درس");

      const res = await fetch("/api/ai/extract-questions", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر استخراج الأسئلة بالذكاء الاصطناعي.");
      } else {
        setQuestions(data.questions || []);
        setAiMessage(
          `تم استخراج ${data.questions?.length || 0} سؤالاً بنجاح عبر (${data.providerUsed}). يمكنك مراجعتها وتعديلها أدناه.`
        );
      }
    } catch {
      setError("حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.");
    } finally {
      setExtracting(false);
    }
  }

  function handleAddQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        id: nanoid(8),
        text: "",
        type: "mcq",
        options: ["", "", "", ""],
        correctIndex: 0,
      },
    ]);
  }

  function handleDeleteQuestion(id: string) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  function updateQuestion(id: string, patch: Partial<QuizQuestion>) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q))
    );
  }

  function handleTypeChange(id: string, newType: "mcq" | "tf") {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        return {
          ...q,
          type: newType,
          options: newType === "tf" ? ["صح", "خطأ"] : ["", "", "", ""],
          correctIndex: 0,
        };
      })
    );
  }

  async function handleSave(status: "draft" | "published") {
    setError("");
    if (!title.trim() || !subject.trim()) {
      setError("يرجى إدخال عنوان الاختبار والمادة.");
      return;
    }
    if (questions.length === 0) {
      setError("يرجى إضافة سؤال واحد على الأقل قبل الحفظ.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: quizId,
          share_code: shareCode,
          title,
          subject,
          grade,
          description,
          questions,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل حفظ الاختبار");
        return;
      }
      const saved: Quiz = data.quiz;
      setQuizId(saved.id);
      setShareCode(saved.share_code);
      if (status === "published") {
        const url = `${window.location.origin}/q/${saved.share_code}`;
        setPublishedUrl(url);
        setAiMessage("تم حفظ ونشر الاختبار بنجاح! يمكنك الآن مشاركة الرابط مع الطلاب.");
      } else {
        setAiMessage("تم حفظ الاختبار كمسودة بنجاح.");
      }
    } catch {
      setError("حدث خطأ أثناء الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  function handleResetNew() {
    setQuizId(undefined);
    setShareCode(undefined);
    setTitle("");
    setSubject("");
    setGrade(GRADES[2]);
    setDescription("");
    setQuestions([]);
    setPdfFile(null);
    setPublishedUrl(null);
    setAiMessage("");
    setError("");
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopiedMsg(label);
    setTimeout(() => setCopiedMsg(""), 2500);
  }

  const whatsappText = publishedUrl
    ? `السلام عليكم طلابنا الأعزاء 🌿\nندعوكم لحل اختبار: *${title}*\nالمادة: ${subject} | ${grade}\nاضغط على الرابط التالي لبدء الاختبار:\n${publishedUrl}\n\nبالتوفيق والنجاح 🌟\nمدرسة طيبة المدائن الشرعية التعليمية الخاصة`
    : "";

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-14">
      <SchoolHeader
        title={quizId ? "تعديل الاختبار" : "إنشاء اختبار جديد"}
        subtitle="إعداد الأسئلة بالذكاء الاصطناعي ومشاركتها مع الطلاب"
        backHref="/"
      />

      <main className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        {/* معلومات الاختبار */}
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 text-lg font-extrabold text-[#0D4A2E]">
            1. بيانات الاختبار الأساسية
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                عنوان الاختبار *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: اختبار درس أركان الإيمان"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                المادة *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: التربية الإسلامية / اللغة العربية"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                الصف المُعد له الاختبار *
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                وصف قصير للاختبار
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تعليمات أو ملاحظة قصيرة للطلاب..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
              />
            </div>
          </div>
        </section>

        {/* رفع PDF واستخراج الأسئلة بالذكاء الاصطناعي */}
        <section className="rounded-2xl border-2 border-dashed border-[#C59B38]/60 bg-gradient-to-br from-white to-amber-50/40 p-5 shadow-sm sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-[#0D4A2E]">
            <Sparkles className="h-5 w-5 text-[#C59B38]" />
            2. استخراج الأسئلة من ملف التحضير (PDF)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-slate-700">
                ملف تحضير الدرس (PDF)
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-emerald-300 bg-white px-4 py-3 text-sm font-semibold text-[#0D4A2E] transition hover:bg-emerald-50">
                <FileUp className="h-5 w-5 shrink-0 text-[#C59B38]" />
                <span className="truncate">
                  {pdfFile ? pdfFile.name : "اضغط لاختيار ملف PDF من جهازك"}
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                عدد الأسئلة المطلوب
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value) || 5)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#0D4A2E]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExtractWithAi}
            disabled={extracting}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#145A32] disabled:opacity-60"
          >
            {extracting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>جاري قراءة التحضير واستخراج الأسئلة بالذكاء الاصطناعي...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 text-amber-300" />
                <span>استخرج الأسئلة بالذكاء الاصطناعي</span>
              </>
            )}
          </button>

          {aiMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{aiMessage}</span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}
        </section>

        {/* محرر الأسئلة */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#0D4A2E]">
              3. مراجعة وتعديل الأسئلة ({questions.length})
            </h2>
            <button
              type="button"
              onClick={handleAddQuestion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D4A2E] bg-white px-4 py-2 text-sm font-bold text-[#0D4A2E] transition hover:bg-emerald-50"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة سؤال جديد</span>
            </button>
          </div>

          {questions.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              لا توجد أسئلة بعد. ارفع ملف PDF واضغط &quot;استخرج الأسئلة بالذكاء الاصطناعي&quot; أو أضف سؤالاً يدوياً.
            </div>
          )}

          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-extrabold text-[#0D4A2E]">
                  السؤال رقم {idx + 1}
                </span>
                <select
                  value={q.type}
                  onChange={(e) =>
                    handleTypeChange(q.id, e.target.value as "mcq" | "tf")
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="mcq">اختيار من متعدد (4 خيارات)</option>
                  <option value="tf">صح أو خطأ (خياران)</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={q.text}
                onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                placeholder="اكتب نص السؤال هنا..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm font-semibold outline-none focus:border-[#0D4A2E]"
              />

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => (
                  <div
                    key={optIdx}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                      q.correctIndex === optIdx
                        ? "border-emerald-500 bg-emerald-50/70"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`correct-${q.id}`}
                      checked={q.correctIndex === optIdx}
                      onChange={() => updateQuestion(q.id, { correctIndex: optIdx })}
                      className="h-4 w-4 accent-[#0D4A2E]"
                      title="تحديد كإجابة صحيحة"
                    />
                    <input
                      type="text"
                      value={opt}
                      readOnly={q.type === "tf"}
                      onChange={(e) => {
                        const next = [...q.options];
                        next[optIdx] = e.target.value;
                        updateQuestion(q.id, { options: next });
                      }}
                      placeholder={`الخيار ${optIdx + 1}`}
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  * الدائرة المحددة باللون الأخضر هي الإجابة الصحيحة
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف السؤال</span>
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* رابط المشاركة بعد النشر */}
        {publishedUrl && (
          <section className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0D4A2E]">
              <Share2 className="h-5 w-5" />
              رابط الاختبار جاهز للمشاركة مع الطلاب
            </h3>
            <p className="mt-2 break-all rounded-xl border border-emerald-200 bg-white p-3 text-sm font-mono text-emerald-950" dir="ltr">
              {publishedUrl}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyText(publishedUrl, "تم نسخ رابط الاختبار!")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#145A32]"
              >
                <Copy className="h-4 w-4" />
                <span>نسخ الرابط</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-green-700"
              >
                <Send className="h-4 w-4" />
                <span>مشاركة مباشرة على واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => copyText(whatsappText, "تم نسخ رسالة الواتساب!")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-green-600 bg-white px-4 py-2.5 text-xs font-bold text-green-700 hover:bg-green-50"
              >
                <Copy className="h-4 w-4" />
                <span>نسخ رسالة واتساب</span>
              </button>
            </div>
            {copiedMsg && (
              <p className="mt-2 text-xs font-bold text-emerald-700">{copiedMsg}</p>
            )}
          </section>
        )}

        {/* أزرار التحكم السفلية */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            disabled={questions.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Eye className="h-4 w-4" />
            <span>معاينة الأسئلة</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("draft")}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 py-3 text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>حفظ كمسودة</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("published")}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D4A2E] py-3 text-sm font-bold text-white shadow-md hover:bg-[#145A32] disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            <span>{saving ? "جاري الحفظ..." : "حفظ ونشر الاختبار"}</span>
          </button>

          <button
            type="button"
            onClick={handleResetNew}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white py-3 text-sm font-bold text-[#0D4A2E] hover:bg-emerald-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>اختبار جديد</span>
          </button>
        </section>
      </main>

      {/* نافذة المعاينة */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#FAF7F0] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                  معاينة الاختبار: {title || "بدون عنوان"}
                </h3>
                <p className="text-xs text-slate-600">
                  {subject} • {grade}
                </p>
              </div>
              <button
                onClick={() => setShowPreview(false)}
                className="rounded-full bg-slate-200 p-2 text-slate-700 hover:bg-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div key={q.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="font-bold text-slate-900">
                    {idx + 1}. {q.text}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((o, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3 py-2 text-sm ${
                          i === q.correctIndex
                            ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-900"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        {o} {i === q.correctIndex ? "✓" : ""}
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
