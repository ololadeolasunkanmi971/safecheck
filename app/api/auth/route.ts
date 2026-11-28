import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  authenticateUser,
  createUser,
  deleteSession,
  getUserByToken,
  isSupabaseConfigured,
} from "@/lib/db";

const SESSION_COOKIE = "safecheck_session";

export async function GET() {
  try {
    const token = cookies().get(SESSION_COOKIE)?.value;
    const user = await getUserByToken(token);
    if (!user) {
      return NextResponse.json({
        user: null,
        provider: isSupabaseConfigured() ? "supabase" : "local",
      });
    }
    return NextResponse.json({
      provider: isSupabaseConfigured() ? "supabase" : "local",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        allergies: user.allergies,
        history: user.history,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        user: null,
        provider: isSupabaseConfigured() ? "supabase" : "unconfigured",
        error: err instanceof Error ? err.message : "Database unavailable.",
      },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action as "login" | "register" | "logout";

    if (action === "logout") {
      const token = cookies().get(SESSION_COOKIE)?.value;
      await deleteSession(token);
      cookies().set(SESSION_COOKIE, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 0,
        path: "/",
      });
      return NextResponse.json({ ok: true, user: null });
    }

    const email = (body.email || "").trim();
    const password = body.password || "";
    const name = (body.name || "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 12) {
      return NextResponse.json(
        { error: "Password must be at least 12 characters." },
        { status: 400 }
      );
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSymbol) {
      return NextResponse.json(
        {
          error:
            "Password must include uppercase and lowercase letters, a number, and a symbol.",
        },
        { status: 400 }
      );
    }

    const result =
      action === "register"
        ? await createUser({
            name: name || email.split("@")[0],
            email,
            password,
            initialAllergies: body.allergies,
            initialHistory: body.history,
          })
        : await authenticateUser({
            email,
            password,
            mergeAllergies: body.allergies,
            mergeHistory: body.history,
          });

    cookies().set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });

    return NextResponse.json({
      provider: result.provider,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        allergies: result.user.allergies,
        history: result.user.history,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed." },
      { status: 400 }
    );
  }
}
