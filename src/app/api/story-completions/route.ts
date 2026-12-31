import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import {
  createStoryCompletion,
  getStoryByShareCode,
  listStories,
  listStoryCompletions,
} from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const storyId = req.nextUrl.searchParams.get("storyId") || undefined;
  const [completions, stories] = await Promise.all([
    listStoryCompletions(storyId),
    listStories(),
  ]);

  const storyMap = new Map(stories.map((s) => [s.id, s]));
  const enriched = completions.map((c) => ({
    ...c,
    storyTitle: storyMap.get(c.story_id)?.title || "قصة محذوفة",
  }));

  return NextResponse.json({ completions: enriched });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const shareCode = String(body.shareCode || "").trim();
    const studentName = String(body.studentName || "").trim();
    const studentGrade = String(body.studentGrade || "").trim();
    const completedParagraphs = Number(body.completedParagraphs || 0);

    if (!shareCode || !studentName || !studentGrade) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم والصف" },
        { status: 400 }
      );
    }

    const story = await getStoryByShareCode(shareCode);
    if (!story || story.status !== "published") {
      return NextResponse.json(
        { error: "هذه القصة غير متاحة حالياً" },
        { status: 404 }
      );
    }

    const completion = await createStoryCompletion({
      story_id: story.id,
      student_name: studentName,
      student_grade: studentGrade,
      completed_paragraphs: completedParagraphs,
      total_paragraphs: story.paragraphs.length,
    });

    return NextResponse.json({ completion });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل تسجيل الإنجاز" },
      { status: 500 }
    );
  }
}
