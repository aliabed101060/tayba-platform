import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { getTeacherById, updateTeacherAiKeys } from "@/lib/db";

export async function GET() {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const teacher = await getTeacherById(session.teacherId);
  return NextResponse.json({
    hasGeminiKey: Boolean(teacher?.ai_gemini_key || process.env.GEMINI_API_KEY),
    hasGroqKey: Boolean(teacher?.ai_groq_key || process.env.GROQ_API_KEY),
    hasPersonalGeminiKey: Boolean(teacher?.ai_gemini_key),
    hasPersonalGroqKey: Boolean(teacher?.ai_groq_key),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const body = await req.json();
  await updateTeacherAiKeys(session.teacherId, {
    ai_gemini_key: body.ai_gemini_key ? String(body.ai_gemini_key).trim() : null,
    ai_groq_key: body.ai_groq_key ? String(body.ai_groq_key).trim() : null,
  });
  return NextResponse.json({ ok: true });
}
