import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import {
  createQuizSubmission,
  getQuizByShareCode,
  listQuizzes,
  listQuizSubmissions,
} from "@/lib/db";

function calculateEvaluation(percentage: number): string {
  if (percentage >= 90) return "ممتاز 🌟";
  if (percentage >= 80) return "جيد جداً 👏";
  if (percentage >= 70) return "جيد 👍";
  if (percentage >= 50) return "مقبول 💪";
  return "يحتاج إلى مراجعة 📖";
}

export async function GET(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const quizId = req.nextUrl.searchParams.get("quizId") || undefined;
  const [submissions, quizzes] = await Promise.all([
    listQuizSubmissions(quizId),
    listQuizzes(),
  ]);

  const quizMap = new Map(quizzes.map((q) => [q.id, q]));
  const enriched = submissions.map((s) => ({
    ...s,
    quizTitle: quizMap.get(s.quiz_id)?.title || "اختبار محذوف",
    quizSubject: quizMap.get(s.quiz_id)?.subject || "",
  }));

  const count = enriched.length;
  const averagePercentage =
    count > 0
      ? Math.round(
          (enriched.reduce((sum, s) => sum + Number(s.percentage || 0), 0) / count) *
            10
        ) / 10
      : 0;

  return NextResponse.json({
    submissions: enriched,
    stats: {
      count,
      averagePercentage,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const shareCode = String(body.shareCode || "").trim();
    const studentName = String(body.studentName || "").trim();
    const studentGrade = String(body.studentGrade || "").trim();
    const rawAnswers = Array.isArray(body.answers) ? body.answers : [];

    if (!shareCode || !studentName || !studentGrade) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم والصف" },
        { status: 400 }
      );
    }

    const quiz = await getQuizByShareCode(shareCode);
    if (!quiz || quiz.status !== "published") {
      return NextResponse.json(
        { error: "هذا الاختبار غير متاح حالياً" },
        { status: 404 }
      );
    }

    let score = 0;
    const gradedAnswers = quiz.questions.map((q) => {
      const found = rawAnswers.find(
        (a: { questionId?: string; selectedIndex?: number }) => a.questionId === q.id
      );
      const selectedIndex = typeof found?.selectedIndex === "number" ? found.selectedIndex : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) score++;
      return {
        questionId: q.id,
        selectedIndex,
        isCorrect,
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage =
      totalQuestions > 0 ? Math.round((score / totalQuestions) * 1000) / 10 : 0;
    const evaluation = calculateEvaluation(percentage);

    const submission = await createQuizSubmission({
      quiz_id: quiz.id,
      student_name: studentName,
      student_grade: studentGrade,
      score,
      total_questions: totalQuestions,
      percentage,
      evaluation,
      answers: gradedAnswers,
    });

    return NextResponse.json({ submission });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل تسليم النتيجة" },
      { status: 500 }
    );
  }
}
