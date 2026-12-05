import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { UserRole } from "@/lib/roles";
import { apiError, readBody, requireValue } from "@/lib/server/errors";
import {
  parseAdminFlag,
  parseApprovedFlag,
  parseDoctorId,
  parseRole,
  parseUserId,
  requireAdmin,
  selectAdminUser,
} from "@/lib/server/admin-users";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const userId = parseUserId((await params).id);
    const body = await readBody(request);
    const updates: {
      role?: UserRole;
      admin?: boolean;
      doctorId?: number | null;
      approved?: boolean;
    } = {};

    if (Object.hasOwn(body, "role")) updates.role = parseRole(body.role);
    if (Object.hasOwn(body, "admin"))
      updates.admin = parseAdminFlag(body.admin);
    if (Object.hasOwn(body, "doctorId"))
      updates.doctorId = parseDoctorId(body.doctorId);
    if (Object.hasOwn(body, "approved"))
      updates.approved = parseApprovedFlag(body.approved);

    requireValue(
      Object.keys(updates).length > 0,
      "Keine gültigen Änderungen angegeben.",
    );

    const updated = db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({ id: users.id })
      .get();
    requireValue(updated, "Benutzer nicht gefunden.", 404);

    return NextResponse.json(selectAdminUser(userId), { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const userId = parseUserId((await params).id);

    const deleted = db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id })
      .get();
    requireValue(deleted, "Benutzer nicht gefunden.", 404);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}
