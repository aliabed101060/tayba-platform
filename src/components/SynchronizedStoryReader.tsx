"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw, Send, Volume2 } from "lucide-react";
import { StoryParagraph, WordTiming } from "@/types";

interface SynchronizedStoryReaderProps {
  title: string;
  category: string;
  targetGrade: string;
  paragraphs: StoryParagraph[];
  audioUrl: string | null;
  audioTimings: WordTiming[];
  interactive?: boolean;
  onSubmitCompletion?: (completedCount: number) => Promise<void>;
  submitting?: boolean;
}

function splitParagraphIntoSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?؟])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

export default function SynchronizedStoryReader({
  title,
  category,
  targetGrade,
  paragraphs,
  audioUrl,
  audioTimings,
  interactive = false,
  onSubmitCompletion,
  submitting = false,
}: SynchronizedStoryReaderProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [completedSet, setCompletedSet] = useState<Set<number>>(new Set());

  const structuredParagraphs = useMemo(() => {
    return paragraphs.map((p) => {
      const sentences = splitParagraphIntoSentences(p.text);
      return {
        ...p,
        sentences: sentences.map((s) => s.split(/\s+/).filter(Boolean)),
      };
    });
  }, [paragraphs]);

  useEffect(() => {
    let rafId: number;
    const tick = () => {
      if (audioRef.current && !audioRef.current.paused) {
        setCurrentMs(audioRef.current.currentTime * 1000);
        rafId = requestAnimationFrame(tick);
      }
    };
    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const activeTiming = useMemo(() => {
    if (!isPlaying && currentMs === 0) return null;
    if (!audioTimings || audioTimings.length === 0) return null;
    // البحث عن الكلمة المطابقة للوقت الحالي بدقة
    let found: WordTiming | null = null;
    for (let i = 0; i < audioTimings.length; i++) {
      const t = audioTimings[i];
      if (currentMs >= t.startMs && currentMs <= t.endMs + 120) {
        found = t;
        break;
      }
    }
    return found;
  }, [audioTimings, currentMs, isPlaying]);

  function togglePlay() {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.play();
      setIsPlaying(true);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }

  function handleRestart() {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    setCurrentMs(0);
    audioRef.current.playbackRate = playbackRate;
    audioRef.current.play();
    setIsPlaying(true);
  }

  function handleRateChange(rate: number) {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }

  function markParagraphDone(idx: number) {
    setCompletedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  const allCompleted =
    paragraphs.length > 0 && completedSet.size === paragraphs.length;

  return (
    <div className="space-y-6">
      {/* رأس القصة */}
      <div className="rounded-3xl border border-[#C59B38]/40 bg-gradient-to-l from-[#0D4A2E] to-[#145A32] p-6 text-center text-white shadow-md">
        <div className="mb-2 flex flex-wrap justify-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-white/15 px-3 py-1 text-amber-200">
            {category}
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1 text-emerald-100">
            {targetGrade}
          </span>
        </div>
        <h2 className="font-story text-2xl font-bold leading-relaxed sm:text-3xl">
          {title}
        </h2>
      </div>

      {/* مشغل الصوت المتزامن */}
      {audioUrl && (
        <div className="sticky top-16 z-20 rounded-2xl border-2 border-[#C59B38] bg-white p-4 shadow-lg">
          <audio
            ref={audioRef}
            src={audioUrl}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentMs(0);
            }}
            onPause={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0D4A2E] text-white shadow-md transition hover:bg-[#145A32]"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                title="إعادة من البداية"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#0D4A2E]">
                  <Volume2 className="h-4 w-4 text-[#C59B38]" />
                  <span>الاستماع للقصة (قراءة متزامنة)</span>
                </p>
                <p className="text-xs text-slate-500">
                  استمع وتابع تظليل الجملة والكلمة أثناء القراءة
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">السرعة:</span>
              {[0.75, 1, 1.25].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRateChange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    playbackRate === r
                      ? "bg-[#0D4A2E] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* فقرات القصة والصور */}
      <div className="space-y-6">
        {structuredParagraphs.map((p, pIdx) => {
          const isDone = completedSet.has(pIdx);
          return (
            <article
              key={p.id}
              className={`rounded-3xl border-2 bg-white p-5 shadow-sm transition sm:p-7 ${
                isDone ? "border-emerald-400 bg-emerald-50/20" : "border-amber-200/70"
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-[#8A6719]">
                  الفقرة {pIdx + 1}
                </span>
                {isDone && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    تمت القراءة
                  </span>
                )}
              </div>

              <div className="font-story text-xl leading-[2.4] text-slate-900 sm:text-2xl">
                {p.sentences.map((words, sIdx) => {
                  const isSentenceActive =
                    activeTiming?.paragraphIndex === pIdx &&
                    activeTiming?.sentenceIndex === sIdx;

                  return (
                    <span
                      key={sIdx}
                      className={`inline transition-colors duration-150 ${
                        isSentenceActive
                          ? "rounded-xl bg-amber-100/90 px-1.5 py-0.5"
                          : ""
                      }`}
                    >
                      {words.map((word, wIdx) => {
                        const isWordActive =
                          isSentenceActive && activeTiming?.wordIndex === wIdx;
                        return (
                          <span key={wIdx}>
                            <span
                              className={`inline-block transition-all duration-100 ${
                                isWordActive
                                  ? "scale-105 rounded-lg bg-[#0D4A2E] px-2 py-0.5 text-white shadow-sm"
                                  : ""
                              }`}
                            >
                              {word}
                            </span>{" "}
                          </span>
                        );
                      })}
                    </span>
                  );
                })}
              </div>

              {p.imageUrl && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-amber-200/70 bg-amber-50/40">
                  <img
                    src={p.imageUrl}
                    alt={`صورة الفقرة ${pIdx + 1}`}
                    className="mx-auto max-h-80 w-full object-cover"
                  />
                </div>
              )}

              {interactive && (
                <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => markParagraphDone(pIdx)}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                      isDone
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "border-2 border-[#0D4A2E] bg-white text-[#0D4A2E] hover:bg-emerald-50"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isDone ? "تم إنجاز هذه الفقرة ✓" : "أنجزت هذه الفقرة"}</span>
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* زر إرسال النتيجة للمعلم */}
      {interactive && onSubmitCompletion && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 text-center shadow-sm">
          <p className="mb-3 text-sm font-semibold text-slate-700">
            تم إنجاز{" "}
            <strong className="text-[#0D4A2E]">
              {completedSet.size} من {paragraphs.length}
            </strong>{" "}
            فقرات
          </p>
          <button
            type="button"
            disabled={!allCompleted || submitting}
            onClick={() => onSubmitCompletion(completedSet.size)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] py-3.5 text-base font-bold text-white shadow-md transition hover:bg-[#145A32] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-10"
          >
            <Send className="h-5 w-5" />
            <span>
              {submitting ? "جاري الإرسال..." : "إرسال نتيجتي للمعلم"}
            </span>
          </button>
          {!allCompleted && (
            <p className="mt-2 text-xs text-amber-700">
              * اضغط على زر &quot;أنجزت هذه الفقرة&quot; أسفل كل فقرة لتفعيل الإرسال.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
