import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { listQuizzes, listQuizSubmissions, listStories, listStoryCompletions } from "@/lib/db";

export async function GET() {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const [quizzes, submissions, stories, completions] = await Promise.all([
    listQuizzes(),
    listQuizSubmissions(),
    listStories(),
    listStoryCompletions(),
  ]);

  const totalQuizzes = quizzes.length;
  const publishedQuizzes = quizzes.filter((q) => q.status === "published").length;
  const totalParticipations = submissions.length;
  const avgPercentage =
    submissions.length > 0
      ? Math.round(
          (submissions.reduce((acc, s) => acc + Number(s.percentage || 0), 0) /
            submissions.length) *
            10
        ) / 10
      : 0;

  return NextResponse.json({
    totalQuizzes,
    publishedQuizzes,
    totalParticipations,
    avgPercentage,
    totalStories: stories.length,
    totalStoryCompletions: completions.length,
  });
}
