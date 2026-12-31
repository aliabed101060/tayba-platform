import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { listStories, saveStory } from "@/lib/db";

export async function GET() {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const stories = await listStories();
  return NextResponse.json({ stories });
}

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const story = await saveStory({
      id: body.id || undefined,
      share_code: body.share_code || undefined,
      teacher_id: session.teacherId,
      title: String(body.title || "").trim(),
      target_grade: String(body.target_grade || "الصف الثالث").trim(),
      category: String(body.category || "تربوية").trim(),
      length_type:
        body.length_type === "medium" || body.length_type === "long"
          ? body.length_type
          : "short",
      character_sheet: String(body.character_sheet || ""),
      paragraphs: Array.isArray(body.paragraphs) ? body.paragraphs : [],
      audio_url: body.audio_url || null,
      audio_timings: Array.isArray(body.audio_timings) ? body.audio_timings : [],
      status:
        body.status === "published"
          ? "published"
          : body.status === "stopped"
          ? "stopped"
          : "draft",
      published_at: body.published_at || null,
    });
    return NextResponse.json({ story });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل حفظ القصة" },
      { status: 500 }
    );
  }
}
