import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getTeacherSession } from "@/lib/auth";
import { generateConsistentImageBuffer } from "@/lib/ai";
import { saveMediaFile } from "@/lib/db";
import { StoryParagraph } from "@/types";

export async function POST(req: NextRequest) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const paragraphs: StoryParagraph[] = Array.isArray(body.paragraphs)
      ? body.paragraphs
      : [];
    const characterSheet = String(body.character_sheet || "");
    if (paragraphs.length === 0) {
      return NextResponse.json({ error: "لا توجد فقرات لتوليد الصور" }, { status: 400 });
    }

    // بذرة ثابتة للقصة كلها للحفاظ على تناسق الشخصيات
    const baseSeed = Math.floor(10000 + Math.random() * 89999);
    const updatedParagraphs: StoryParagraph[] = [];

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      const scenePrompt =
        p.imagePrompt?.trim() ||
        `Warm children's storybook illustration representing this Arabic story scene: ${p.text.slice(0, 120)}`;

      const buffer = await generateConsistentImageBuffer({
        characterSheet,
        scenePrompt,
        seed: baseSeed,
      });

      const filename = `story-img-${nanoid(8)}-${i + 1}.jpg`;
      const imageUrl = await saveMediaFile(filename, buffer, "image/jpeg");

      updatedParagraphs.push({
        ...p,
        imagePrompt: scenePrompt,
        imageUrl,
      });
    }

    return NextResponse.json({ paragraphs: updatedParagraphs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل توليد الصور" },
      { status: 500 }
    );
  }
}
