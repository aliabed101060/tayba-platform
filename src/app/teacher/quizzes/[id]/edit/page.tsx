"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QuizEditor from "@/components/QuizEditor";
import { Quiz } from "@/types";

export default function EditQuizPage() {
  const params = useParams<{ id: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/quizzes/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.quiz) setQuiz(data.quiz);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] text-sm font-bold text-[#0D4A2E]">
        جاري تحميل الاختبار...
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] text-sm font-bold text-red-700">
        الاختبار غير موجود
      </div>
    );
  }

  return <QuizEditor initialQuiz={quiz} />;
}
