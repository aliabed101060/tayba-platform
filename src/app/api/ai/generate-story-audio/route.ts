import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getTeacherSession } from "@/lib/auth";
import { synthesizeStoryAudio } from "@/lib/tts";
import { saveMediaFile } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const paragraphs: string[] = Array.isArray(body.paragraphs)
      ? body.paragraphs.map((p: unknown) =>
          typeof p === "string" ? p : String((p as { text?: string })?.text || "")
        )
      : [];
    const voice = body.voice ? String(body.voice) : "ar-SA-ZariyahNeural";

    if (paragraphs.filter((p) => p.trim()).length === 0) {
      return NextResponse.json({ error: "نص القصة فارغ" }, { status: 400 });
    }

    const { audioBuffer, timings } = await synthesizeStoryAudio({
      paragraphs,
      voice,
    });

    const filename = `story-audio-${nanoid(8)}.mp3`;
    const audioUrl = await saveMediaFile(filename, audioBuffer, "audio/mpeg");

    return NextResponse.json({
      audio_url: audioUrl,
      audio_timings: timings,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل توليد الصوت" },
      { status: 500 }
    );
  }
}
