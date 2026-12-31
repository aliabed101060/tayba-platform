"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import StoryEditor from "@/components/StoryEditor";
import { Story } from "@/types";

export default function EditStoryPage() {
  const params = useParams<{ id: string }>();
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/stories/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.story) setStory(data.story);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] text-sm font-bold text-[#0D4A2E]">
        جاري تحميل القصة...
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] text-sm font-bold text-red-700">
        القصة غير موجودة
      </div>
    );
  }

  return <StoryEditor initialStory={story} />;
}
