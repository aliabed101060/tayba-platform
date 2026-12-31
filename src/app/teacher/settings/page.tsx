"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Save, Sparkles } from "lucide-react";
import SchoolHeader from "@/components/SchoolHeader";

export default function TeacherSettingsPage() {
  const [geminiKey, setGeminiKey] = useState("");
  const [groqKey, setGroqKey] = useState("");
  const [status, setStatus] = useState<{
    hasGeminiKey: boolean;
    hasGroqKey: boolean;
    hasPersonalGeminiKey: boolean;
    hasPersonalGroqKey: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/teacher/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStatus(data);
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/teacher/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ai_gemini_key: geminiKey || undefined,
          ai_groq_key: groqKey || undefined,
        }),
      });
      if (res.ok) {
        setMsg("تم حفظ مفاتيح الذكاء الاصطناعي بنجاح!");
        setGeminiKey("");
        setGroqKey("");
        const refreshed = await fetch("/api/teacher/settings").then((r) => r.json());
        setStatus(refreshed);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <SchoolHeader
        title="إعدادات الذكاء الاصطناعي"
        subtitle="ربط المفاتيح المجانية الخاصة بحسابك"
        backHref="/"
      />

      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 text-[#0D4A2E]">
            <Sparkles className="h-6 w-6 text-[#C59B38]" />
            <h2 className="text-lg font-extrabold">حالة خدمات الذكاء الاصطناعي</h2>
          </div>

          {status && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm">
                <p className="font-bold text-emerald-950">Google Gemini (الأساسي)</p>
                <p className="mt-1 text-xs text-emerald-800">
                  {status.hasGeminiKey ? "✅ مفعّل وجاهز" : "⚠️ غير مضاف بعد"}
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-sm">
                <p className="font-bold text-amber-950">Groq (الاحتياطي التلقائي)</p>
                <p className="mt-1 text-xs text-amber-800">
                  {status.hasGroqKey ? "✅ مفعّل وجاهز" : "اختياري (يوصى به كاحتياط)"}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-bold text-emerald-950">
                مفتاح Google Gemini الخاص بك
              </label>
              <div className="relative">
                <KeyRound className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-10 pl-3 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-emerald-950">
                مفتاح Groq الاحتياطي (اختياري)
              </label>
              <div className="relative">
                <KeyRound className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-10 pl-3 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>
            </div>

            {msg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>{msg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] py-3 text-sm font-bold text-white transition hover:bg-[#145A32]"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "جاري الحفظ..." : "حفظ المفاتيح"}</span>
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-amber-200 bg-[#FAF7F0] p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-bold text-[#0D4A2E]">
              كيف تحصل على مفتاح مجاني في دقيقتين؟
            </p>
            <ol className="mt-2 list-inside list-decimal space-y-1">
              <li>
                افتح{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#0D4A2E] underline"
                >
                  Google AI Studio
                </a>{" "}
                وسجل الدخول بحساب جوجل، ثم اضغط Create API Key.
              </li>
              <li>
                للمفتاح الاحتياطي، افتح{" "}
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#0D4A2E] underline"
                >
                  Groq Console
                </a>{" "}
                وأنشئ مفتاحاً مجانياً.
              </li>
              <li>الصق المفتاح هنا واضغط حفظ.</li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}
