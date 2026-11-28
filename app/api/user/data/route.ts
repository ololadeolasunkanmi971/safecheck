import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUserByToken, updateUserData } from "@/lib/db";

const SESSION_COOKIE = "safecheck_session";

export async function GET() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const user = await getUserByToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({
    allergies: user.allergies,
    history: user.history,
  });
}

export async function PUT(req: Request) {
  try {
    const token = cookies().get(SESSION_COOKIE)?.value;
    const user = await getUserByToken(token);
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const updated = await updateUserData(user.id, {
      allergies: body.allergies,
      history: body.history,
      addHistoryEntry: body.addHistoryEntry,
      clearHistory: body.clearHistory,
    });

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      allergies: updated.allergies,
      history: updated.history,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save user data" },
      { status: 500 }
    );
  }
}
