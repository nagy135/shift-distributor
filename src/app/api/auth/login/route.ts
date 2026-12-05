import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  AuthConfigurationError,
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
} from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Invalid email or password" }),
        { status: 400 },
      );
    }

    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .get();
    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
      });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
      });
    }

    if (!user.approved) {
      return new Response(
        JSON.stringify({
          error: "Ihr Konto wartet auf Freischaltung durch die Administration.",
          code: "PENDING_APPROVAL",
        }),
        { status: 403 },
      );
    }

    const payload = { id: user.id, email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    const cookieStore = await cookies();
    cookieStore.set("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REFRESH_TOKEN_TTL_SECONDS,
    });

    return new Response(JSON.stringify({ accessToken }), { status: 200 });
  } catch (error) {
    console.error("Login failed", error);

    if (error instanceof AuthConfigurationError) {
      return new Response(
        JSON.stringify({ error: "Authentication is not configured" }),
        { status: 503 },
      );
    }

    return new Response(JSON.stringify({ error: "Failed to login" }), {
      status: 500,
    });
  }
}
