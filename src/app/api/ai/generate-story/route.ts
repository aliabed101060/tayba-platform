import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { getTeacherById } from "@/lib/db";
import { generateDiacritizedStory } from "@/lib/ai";
import { StoryLength } from "@/types";

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const topic = String(body.topic || "").trim();
    const length: StoryLength =
      body.length === "medium" || body.length === "long" ? body.length : "short";

    if (!topic) {
      return NextResponse.json(
        { error: "يرجى كتابة موضوع القصة أولاً" },
        { status: 400 }
      );
    }

    const teacher = await getTeacherById(session.teacherId);
    const result = await generateDiacritizedStory({
      topic,
      length,
      teacherKeys: {
        geminiKey: teacher?.ai_gemini_key,
        groqKey: teacher?.ai_groq_key,
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل توليد القصة" },
      { status: 500 }
    );
  }
}
