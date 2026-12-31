import { NextRequest, NextResponse } from "next/server";
import { getStoryByShareCode } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const story = await getStoryByShareCode(code);
  if (!story || story.status !== "published") {
    return NextResponse.json(
      { error: "هذه القصة غير متاحة حالياً أو تم إيقاف نشرها من قبل المعلم." },
      { status: 404 }
    );
  }
  return NextResponse.json({ story });
}
