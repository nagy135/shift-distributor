import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { doctors, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { DEFAULT_USER_ROLE } from "@/lib/roles";
import { apiError, readBody, requireValue } from "@/lib/server/errors";
import {
  hashAdminSetPassword,
  parseAdminFlag,
  parseDoctorId,
  parseEmail,
  parseRole,
  requireAdmin,
  selectAdminUser,
} from "@/lib/server/admin-users";

const ONLINE_WINDOW_MS = 30 * 1000;

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);

    const now = Date.now();
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        admin: users.admin,
        doctorId: users.doctorId,
        doctorName: doctors.name,
        approved: users.approved,
        lastOnlineAt: users.lastOnlineAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .leftJoin(doctors, eq(users.doctorId, doctors.id));

    return NextResponse.json(
      rows.map((row) => {
        const lastOnlineAt = row.lastOnlineAt
          ? new Date(row.lastOnlineAt)
          : null;

        return {
          ...row,
          isOnline:
            lastOnlineAt !== null &&
            now - lastOnlineAt.getTime() <= ONLINE_WINDOW_MS,
        };
      }),
      { status: 200 },
    );
  } catch (error) {
    return apiError(error);
  }
}

// Admin-created accounts are approved immediately.
export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await readBody(request);

    const email = parseEmail(body.email);
    const role =
      body.role === undefined ? DEFAULT_USER_ROLE : parseRole(body.role);
    const admin = body.admin === undefined ? false : parseAdminFlag(body.admin);
    const doctorId =
      body.doctorId === undefined ? null : parseDoctorId(body.doctorId);
    const passwordHash = await hashAdminSetPassword(body.password);

    requireValue(
      !db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .get(),
      "Diese E-Mail-Adresse ist bereits vergeben.",
      409,
    );

    const created = db
      .insert(users)
      .values({ email, passwordHash, role, admin, doctorId, approved: true })
      .returning({ id: users.id })
      .get();

    return NextResponse.json(
      { ...selectAdminUser(created.id), isOnline: false },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
