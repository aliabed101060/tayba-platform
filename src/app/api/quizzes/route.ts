import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { listQuizzes, saveQuiz } from "@/lib/db";

export async function GET() {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const quizzes = await listQuizzes();
  return NextResponse.json({ quizzes });
}

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const quiz = await saveQuiz({
      id: body.id || undefined,
      share_code: body.share_code || undefined,
      teacher_id: session.teacherId,
      title: String(body.title || "").trim(),
      subject: String(body.subject || "").trim(),
      grade: String(body.grade || "").trim(),
      description: String(body.description || "").trim(),
      questions: Array.isArray(body.questions) ? body.questions : [],
      status: body.status === "published" ? "published" : body.status === "stopped" ? "stopped" : "draft",
      published_at: body.published_at || null,
    });
    return NextResponse.json({ quiz });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل حفظ الاختبار" },
      { status: 500 }
    );
  }
}
