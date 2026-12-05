import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { DEFAULT_USER_ROLE } from "@/lib/roles";
import { MAX_PASSWORD_BYTES, MIN_USER_PASSWORD_LENGTH } from "@/lib/passwords";
import { apiError, readBody, requireValue } from "@/lib/server/errors";
import { parseEmail } from "@/lib/server/admin-users";
import { notifyAdminsOfPendingRegistration } from "@/lib/server/registration-emails";

// Self-registration creates a locked account. It can neither log in nor use
// the API until an admin approves it on the users page.
export async function POST(req: NextRequest) {
  try {
    const body = await readBody(req);
    const email = parseEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";
    requireValue(
      password.length >= MIN_USER_PASSWORD_LENGTH,
      `Das Passwort muss mindestens ${MIN_USER_PASSWORD_LENGTH} Zeichen lang sein.`,
    );
    requireValue(
      Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES,
      "Das Passwort ist zu lang.",
    );
    requireValue(
      !db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .get(),
      "Diese E-Mail-Adresse ist bereits registriert.",
      409,
    );

    const passwordHash = await bcrypt.hash(password, 10);
    db.insert(users)
      .values({ email, passwordHash, role: DEFAULT_USER_ROLE, approved: false })
      .run();

    void notifyAdminsOfPendingRegistration(email);

    return NextResponse.json({ pendingApproval: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
