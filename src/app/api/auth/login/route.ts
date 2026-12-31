import { NextRequest, NextResponse } from "next/server";
import { authenticateTeacher } from "@/lib/db";
import {
  getSessionCookieName,
  getTeacherSession,
  signSession,
} from "@/lib/auth";

export async function GET() {
  const session = await getTeacherSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, teacher: session });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = String(body?.passcode || "").trim();
    const username = body?.username ? String(body.username).trim() : undefined;

    if (!passcode) {
      return NextResponse.json(
        { error: "يرجى إدخال رمز المرور" },
        { status: 400 }
      );
    }

    const teacher = await authenticateTeacher(passcode, username);
    if (!teacher) {
      return NextResponse.json(
        { error: "رمز المرور غير صحيح" },
        { status: 401 }
      );
    }

    const token = signSession({
      teacherId: teacher.id,
      username: teacher.username,
      displayName: teacher.display_name,
      isAdmin: teacher.is_admin,
    });

    const res = NextResponse.json({
      authenticated: true,
      teacher: {
        teacherId: teacher.id,
        username: teacher.username,
        displayName: teacher.display_name,
        isAdmin: teacher.is_admin,
      },
    });

    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "خطأ في تسجيل الدخول" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(getSessionCookieName());
  return res;
}
