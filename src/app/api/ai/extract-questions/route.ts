import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { getTeacherById } from "@/lib/db";
import { generateQuizQuestionsFromPdf } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const questionCount = Math.min(30, Math.max(1, Number(formData.get("questionCount") || 5)));
    const subject = String(formData.get("subject") || "عامة");
    const grade = String(formData.get("grade") || "الصف الرابع");
    const title = String(formData.get("title") || "اختبار");

    if (!file) {
      return NextResponse.json(
        { error: "يرجى إرفاق ملف التحضير (PDF) أولاً" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);
    const teacher = await getTeacherById(session.teacherId);

    const result = await generateQuizQuestionsFromPdf({
      pdfBuffer,
      questionCount,
      subject,
      grade,
      title,
      teacherKeys: {
        geminiKey: teacher?.ai_gemini_key,
        groqKey: teacher?.ai_groq_key,
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل استخراج الأسئلة" },
      { status: 500 }
    );
  }
}
