import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { apiError, readBody, requireValue } from "@/lib/server/errors";
import {
  hashAdminSetPassword,
  parseUserId,
  requireAdmin,
} from "@/lib/server/admin-users";

// Admin override for forgotten passwords. The user can replace the temporary
// password in their profile afterwards.
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const userId = parseUserId((await params).id);
    const body = await readBody(request);
    const passwordHash = await hashAdminSetPassword(body.password);

    const updated = db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, userId))
      .returning({ id: users.id })
      .get();
    requireValue(updated, "Benutzer nicht gefunden.", 404);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}
