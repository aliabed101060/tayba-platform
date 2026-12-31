"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import {
  CheckCircle2,
  Copy,
  Eye,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  GRADES,
  STORY_CATEGORIES,
  Story,
  StoryLength,
  StoryParagraph,
  WordTiming,
} from "@/types";
import SchoolHeader from "@/components/SchoolHeader";
import SynchronizedStoryReader from "@/components/SynchronizedStoryReader";

interface StoryEditorProps {
  initialStory?: Story | null;
}

export default function StoryEditor({ initialStory }: StoryEditorProps) {
  const [storyId, setStoryId] = useState<string | undefined>(initialStory?.id);
  const [shareCode, setShareCode] = useState<string | undefined>(
    initialStory?.share_code
  );
  const [topic, setTopic] = useState("");
  const [lengthType, setLengthType] = useState<StoryLength>(
    initialStory?.length_type || "short"
  );

  const [title, setTitle] = useState(initialStory?.title || "");
  const [targetGrade, setTargetGrade] = useState(
    initialStory?.target_grade || GRADES[2]
  );
  const [category, setCategory] = useState(
    initialStory?.category || STORY_CATEGORIES[1]
  );
  const [characterSheet, setCharacterSheet] = useState(
    initialStory?.character_sheet || ""
  );
  const [paragraphs, setParagraphs] = useState<StoryParagraph[]>(
    initialStory?.paragraphs || []
  );
  const [audioUrl, setAudioUrl] = useState<string | null>(
    initialStory?.audio_url || null
  );
  const [audioTimings, setAudioTimings] = useState<WordTiming[]>(
    initialStory?.audio_timings || []
  );
  const [voice, setVoice] = useState("ar-SA-ZariyahNeural");

  const [generatingStory, setGeneratingStory] = useState(false);
  const [generatingImages, setGeneratingImages] = useState(false);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(
    initialStory?.status === "published" && initialStory.share_code
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/s/${initialStory.share_code}`
      : null
  );

  async function handleGenerateStory() {
    setError("");
    setMessage("");
    if (!topic.trim()) {
      setError("يرجى كتابة موضوع القصة أولاً.");
      return;
    }
    setGeneratingStory(true);
    try {
      const res = await fetch("/api/ai/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, length: lengthType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل توليد القصة");
        return;
      }
      setTitle(data.title || topic);
      if (data.target_grade) setTargetGrade(data.target_grade);
      if (data.category) setCategory(data.category);
      setCharacterSheet(data.character_sheet || "");
      setParagraphs(data.paragraphs || []);
      setAudioUrl(null);
      setAudioTimings([]);
      setMessage(
        `تم تأليف القصة المشكّلة بالحركات بنجاح عبر (${data.providerUsed})! يمكنك الآن توليد الصور والصوت.`
      );
    } catch {
      setError("حدث خطأ أثناء توليد القصة.");
    } finally {
      setGeneratingStory(false);
    }
  }

  async function handleGenerateImages() {
    setError("");
    setMessage("");
    if (paragraphs.length === 0) {
      setError("يرجى توليد القصة أو كتابتها أولاً.");
      return;
    }
    setGeneratingImages(true);
    try {
      const res = await fetch("/api/ai/generate-story-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paragraphs, character_sheet: characterSheet }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل توليد الصور");
        return;
      }
      setParagraphs(data.paragraphs || []);
      setMessage("تم توليد صور معبرة ومتناسقة الشخصيات لكل فقرة بنجاح!");
    } catch {
      setError("حدث خطأ أثناء توليد الصور.");
    } finally {
      setGeneratingImages(false);
    }
  }

  async function handleGenerateAudio() {
    setError("");
    setMessage("");
    if (paragraphs.length === 0) {
      setError("يرجى توليد القصة أو كتابتها أولاً.");
      return;
    }
    setGeneratingAudio(true);
    try {
      const res = await fetch("/api/ai/generate-story-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paragraphs, voice }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل توليد الصوت");
        return;
      }
      setAudioUrl(data.audio_url);
      setAudioTimings(data.audio_timings || []);
      setMessage("تم توليد الصوت العربي المتزامن مع الكلمات والجمل بنجاح!");
    } catch {
      setError("حدث خطأ أثناء توليد الصوت.");
    } finally {
      setGeneratingAudio(false);
    }
  }

  async function handleSave(status: "draft" | "published") {
    setError("");
    if (!title.trim() || paragraphs.length === 0) {
      setError("يرجى التأكد من وجود عنوان ونص للقصة قبل الحفظ.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: storyId,
          share_code: shareCode,
          title,
          target_grade: targetGrade,
          category,
          length_type: lengthType,
          character_sheet: characterSheet,
          paragraphs,
          audio_url: audioUrl,
          audio_timings: audioTimings,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل حفظ القصة");
        return;
      }
      const saved: Story = data.story;
      setStoryId(saved.id);
      setShareCode(saved.share_code);
      if (status === "published") {
        const url = `${window.location.origin}/s/${saved.share_code}`;
        setPublishedUrl(url);
        setMessage("تم حفظ القصة ونشرها! يمكنك الآن مشاركة الرابط مع الطلاب.");
      } else {
        setMessage("تم حفظ القصة في مكتبتك بنجاح.");
      }
    } catch {
      setError("حدث خطأ أثناء حفظ القصة.");
    } finally {
      setSaving(false);
    }
  }

  const whatsappText = publishedUrl
    ? `السلام عليكم طلابنا الأعزاء 📖\nندعوكم لقراءة والاستماع إلى قصة: *${title}*\nالتصنيف: ${category} | ${targetGrade}\nاضغط على الرابط التالي لبدء القراءة:\n${publishedUrl}\n\nمدرسة طيبة المدائن الشرعية التعليمية الخاصة 🌿`
    : "";

  return (
    <div className="min-h-screen bg-[#FAF7F0] pb-14">
      <SchoolHeader
        title={storyId ? "تعديل القصة" : "إنشاء قصة جديدة"}
        subtitle="مكتبة القراءة والاستماع — قصص مشكّلة بالحركات بالصور والصوت"
        backHref="/teacher/stories"
        backLabel="العودة للمكتبة"
      />

      <main className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        {/* توليد القصة بالذكاء الاصطناعي */}
        <section className="rounded-2xl border-2 border-dashed border-[#C59B38]/60 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#0D4A2E]">
            <Sparkles className="h-5 w-5 text-[#C59B38]" />
            1. توليد قصة مشكّلة بالذكاء الاصطناعي
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-slate-700">
                موضوع القصة أو فكرتها *
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثال: الصدق والأمانة، بر الوالدين، الطفل المجتهد..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                طول القصة
              </label>
              <select
                value={lengthType}
                onChange={(e) => setLengthType(e.target.value as StoryLength)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#0D4A2E]"
              >
                <option value="short">قصيرة (3-4 فقرات)</option>
                <option value="medium">متوسطة (5-6 فقرات)</option>
                <option value="long">طويلة (7-9 فقرات)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateStory}
            disabled={generatingStory}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#145A32] disabled:opacity-60"
          >
            {generatingStory ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>جاري تأليف القصة وتشكيلها بالحركات...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 text-amber-300" />
                <span>توليد قصة بالذكاء الاصطناعي</span>
              </>
            )}
          </button>
        </section>

        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* بيانات القصة والنص المشكّل */}
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0D4A2E]">
            2. مراجعة وتعديل القصة المشكّلة
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                عنوان القصة
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#0D4A2E]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                الصف المستهدف
              </label>
              <select
                value={targetGrade}
                onChange={(e) => setTargetGrade(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#0D4A2E]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                موضوع القصة
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#0D4A2E]"
              >
                {STORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">
                فقرات القصة المشكّلة ({paragraphs.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setParagraphs((prev) => [
                    ...prev,
                    { id: nanoid(8), text: "", imagePrompt: "" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[#0D4A2E] px-3 py-1.5 text-xs font-bold text-[#0D4A2E] hover:bg-emerald-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة فقرة</span>
              </button>
            </div>

            {paragraphs.map((p, idx) => (
              <div
                key={p.id}
                className="rounded-2xl border border-amber-200 bg-[#FAF7F0]/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-[#8A6719]">
                    الفقرة {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setParagraphs((prev) => prev.filter((item) => item.id !== p.id))
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف</span>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={p.text}
                  onChange={(e) =>
                    setParagraphs((prev) =>
                      prev.map((item) =>
                        item.id === p.id ? { ...item, text: e.target.value } : item
                      )
                    )
                  }
                  className="font-story w-full rounded-xl border border-slate-200 bg-white p-3 text-lg leading-loose outline-none focus:border-[#0D4A2E]"
                />

                {p.imageUrl && (
                  <img
                    src={p.imageUrl}
                    alt={`صورة الفقرة ${idx + 1}`}
                    className="max-h-56 w-full rounded-xl border border-amber-200 object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* توليد الصور والصوت */}
        <section className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-[#0D4A2E]">
            3. توليد الصور والصوت المتزامن
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleGenerateImages}
              disabled={generatingImages || paragraphs.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#C59B38] bg-amber-50 py-3 text-sm font-bold text-[#8A6719] hover:bg-amber-100 disabled:opacity-50"
            >
              {generatingImages ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>جاري رسم صور الفقرات...</span>
                </>
              ) : (
                <>
                  <ImageIcon className="h-5 w-5" />
                  <span>توليد صور لهذه القصة</span>
                </>
              )}
            </button>

            <div className="flex gap-2">
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700"
              >
                <option value="ar-SA-ZariyahNeural">صوت معلمة (سارة)</option>
                <option value="ar-SA-HamedNeural">صوت معلم (حامد)</option>
              </select>
              <button
                type="button"
                onClick={handleGenerateAudio}
                disabled={generatingAudio || paragraphs.length === 0}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-purple-500 bg-purple-50 py-3 text-sm font-bold text-purple-900 hover:bg-purple-100 disabled:opacity-50"
              >
                {generatingAudio ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>جاري التوليد...</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-5 w-5" />
                    <span>توليد صوت للقصة</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {audioUrl && (
            <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3">
              <p className="mb-2 text-xs font-bold text-purple-900">
                ✅ الملف الصوتي جاهز ومزامن مع الكلمات والجمل! اضغط &quot;معاينة القصة&quot; لتجربة التظليل.
              </p>
              <audio controls src={audioUrl} className="w-full" />
            </div>
          )}
        </section>

        {/* رابط المشاركة */}
        {publishedUrl && (
          <section className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0D4A2E]">
              <Share2 className="h-5 w-5" />
              رابط القصة جاهز للطلاب
            </h3>
            <p className="mt-2 break-all rounded-xl bg-white p-3 text-sm font-mono" dir="ltr">
              {publishedUrl}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publishedUrl);
                  setMessage("تم نسخ رابط القصة!");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] px-4 py-2 text-xs font-bold text-white"
              >
                <Copy className="h-4 w-4" />
                <span>نسخ الرابط</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white"
              >
                <Send className="h-4 w-4" />
                <span>مشاركة على واتساب</span>
              </a>
            </div>
          </section>
        )}

        {/* أزرار الحفظ والمعاينة */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            disabled={paragraphs.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Eye className="h-4 w-4" />
            <span>معاينة القصة</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("draft")}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400 bg-amber-50 py-3 text-sm font-bold text-amber-900 hover:bg-amber-100"
          >
            <Save className="h-4 w-4" />
            <span>حفظ القصة</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave("published")}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] py-3 text-sm font-bold text-white shadow-md hover:bg-[#145A32]"
          >
            <Share2 className="h-4 w-4" />
            <span>{saving ? "جاري الحفظ..." : "حفظ ونشر للطلاب"}</span>
          </button>
        </section>
      </main>

      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FAF7F0] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D4A2E]">
                معاينة القصة كما ستظهر للطالب
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="rounded-full bg-slate-200 p-2 text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SynchronizedStoryReader
              title={title}
              category={category}
              targetGrade={targetGrade}
              paragraphs={paragraphs}
              audioUrl={audioUrl}
              audioTimings={audioTimings}
              interactive={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}
