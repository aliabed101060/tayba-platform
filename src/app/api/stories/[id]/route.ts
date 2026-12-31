import { NextRequest, NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth";
import { deleteStory, getStoryById, updateStoryStatus } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const { id } = await context.params;
  const story = await getStoryById(id);
  if (!story) {
    return NextResponse.json({ error: "القصة غير موجودة" }, { status: 404 });
  }
  return NextResponse.json({ story });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();
  const status = body.status;
  if (!["draft", "published", "stopped"].includes(status)) {
    return NextResponse.json({ error: "حالة غير صالحة" }, { status: 400 });
  }
  const story = await updateStoryStatus(id, status);
  if (!story) {
    return NextResponse.json({ error: "القصة غير موجودة" }, { status: 404 });
  }
  return NextResponse.json({ story });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const { id } = await context.params;
  await deleteStory(id);
  return NextResponse.json({ ok: true });
}
