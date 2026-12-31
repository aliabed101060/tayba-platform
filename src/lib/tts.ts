import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { WordTiming } from "@/types";

export interface TokenizedWord {
  word: string;
  paragraphIndex: number;
  sentenceIndex: number;
  wordIndex: number;
}

export function splitParagraphIntoSentences(text: string): string[] {
  // تقسيم الفقرة إلى جمل مع الحفاظ على علامات الترقيم في نهاية كل جملة
  const parts = text
    .split(/(?<=[.!?؟])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

export function tokenizeParagraphs(paragraphs: string[]): TokenizedWord[] {
  const tokens: TokenizedWord[] = [];
  paragraphs.forEach((pText, pIdx) => {
    const sentences = splitParagraphIntoSentences(pText);
    sentences.forEach((sText, sIdx) => {
      const words = sText.split(/\s+/).filter(Boolean);
      words.forEach((w, wIdx) => {
        tokens.push({
          word: w,
          paragraphIndex: pIdx,
          sentenceIndex: sIdx,
          wordIndex: wIdx,
        });
      });
    });
  });
  return tokens;
}

function normalizeArabicForMatch(str: string): string {
  return str
    .replace(/[\u064B-\u065F\u0670]/g, "") // إزالة التشكيل للمقارنة فقط
    .replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, "")
    .trim();
}

function parseMetadataChunks(rawMeta: string): Array<{
  word: string;
  startMs: number;
  endMs: number;
}> {
  const events: Array<{ word: string; startMs: number; endMs: number }> = [];
  // msedge-tts يرسل عدة كتل JSON متلاصقة أو مفصولة بأسطر
  const jsonBlocks = rawMeta.match(/\{[\s\S]*?\}\s*(?=\{|$)/g) || [];
  for (const block of jsonBlocks) {
    try {
      const parsed = JSON.parse(block);
      const list = Array.isArray(parsed?.Metadata) ? parsed.Metadata : [];
      for (const item of list) {
        if (item?.Type === "WordBoundary" && item?.Data) {
          const startMs = Math.round((item.Data.Offset || 0) / 10000);
          const durationMs = Math.round((item.Data.Duration || 0) / 10000);
          const word = String(item.Data.text?.Text || "").trim();
          if (word) {
            events.push({
              word,
              startMs,
              endMs: startMs + Math.max(durationMs, 80),
            });
          }
        }
      }
    } catch {
      // تجاهل الكتل غير المكتملة
    }
  }
  return events;
}

export async function synthesizeStoryAudio(params: {
  paragraphs: string[];
  voice?: string;
}): Promise<{ audioBuffer: Buffer; timings: WordTiming[] }> {
  const voice = params.voice || "ar-SA-ZariyahNeural";
  const fullText = params.paragraphs.map((p) => p.trim()).filter(Boolean).join("\n\n");
  if (!fullText) {
    throw new Error("نص القصة فارغ");
  }

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
    wordBoundaryEnabled: true,
    sentenceBoundaryEnabled: false,
  });

  const { audioStream, metadataStream } = tts.toStream(fullText);

  const audioBuffer = await new Promise<Buffer>((resolve, reject) => {
    const audioChunks: Buffer[] = [];
    const metaChunks: Buffer[] = [];

    audioStream.on("data", (chunk: Buffer) => audioChunks.push(chunk));
    if (metadataStream) {
      metadataStream.on("data", (chunk: Buffer) => metaChunks.push(chunk));
    }
    audioStream.on("error", (err: Error) => reject(err));
    audioStream.on("end", () => {
      const buf = Buffer.concat(audioChunks);
      const rawMeta = Buffer.concat(metaChunks).toString("utf8");
      (audioStream as unknown as { _rawMeta?: string })._rawMeta = rawMeta;
      resolve(buf);
    });
  });

  const rawMeta = (audioStream as unknown as { _rawMeta?: string })._rawMeta || "";
  const rawEvents = parseMetadataChunks(rawMeta);
  const tokens = tokenizeParagraphs(params.paragraphs);

  // مواءمة توقيت الكلمات القادمة من محرك الصوت مع كلمات الفقرات والجمل بدقة
  const timings: WordTiming[] = [];
  let tokenCursor = 0;

  for (const ev of rawEvents) {
    const normEv = normalizeArabicForMatch(ev.word);
    if (!normEv) continue;

    let matchedIdx = -1;
    // نبحث في نافذة صغيرة للأمام لتفادي أي اختلاف بسيط في علامات الترقيم
    for (let look = tokenCursor; look < Math.min(tokens.length, tokenCursor + 5); look++) {
      const normTok = normalizeArabicForMatch(tokens[look].word);
      if (normTok === normEv || normTok.includes(normEv) || normEv.includes(normTok)) {
        matchedIdx = look;
        break;
      }
    }

    if (matchedIdx !== -1) {
      const tok = tokens[matchedIdx];
      timings.push({
        word: tok.word,
        startMs: ev.startMs,
        endMs: ev.endMs,
        paragraphIndex: tok.paragraphIndex,
        sentenceIndex: tok.sentenceIndex,
        wordIndex: tok.wordIndex,
      });
      tokenCursor = matchedIdx + 1;
    } else if (tokenCursor < tokens.length) {
      const tok = tokens[tokenCursor];
      timings.push({
        word: tok.word,
        startMs: ev.startMs,
        endMs: ev.endMs,
        paragraphIndex: tok.paragraphIndex,
        sentenceIndex: tok.sentenceIndex,
        wordIndex: tok.wordIndex,
      });
      tokenCursor++;
    }
  }

  return { audioBuffer, timings };
}
