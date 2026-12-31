import { NextRequest, NextResponse } from "next/server";
import { getQuizByShareCode } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const quiz = await getQuizByShareCode(code);
  if (!quiz || quiz.status !== "published") {
    return NextResponse.json(
      { error: "هذا الاختبار غير متاح حالياً أو تم إيقاف نشره من قبل المعلم." },
      { status: 404 }
    );
  }
  return NextResponse.json({ quiz });
}
