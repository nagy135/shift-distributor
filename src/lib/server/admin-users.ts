import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getUserFromAuthHeader } from "@/lib/authz";
import { db } from "@/lib/db";
import { doctors, users } from "@/lib/db/schema";
import { MAX_PASSWORD_BYTES, MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/passwords";
import { USER_ROLES, type UserRole } from "@/lib/roles";
import { requireValue } from "@/lib/server/errors";

export async function requireAdmin(request: Request) {
  const user = await getUserFromAuthHeader(
    request.headers.get("authorization"),
  );
  requireValue(user, "Bitte anmelden.", 401);
  requireValue(user.admin, "Keine Berechtigung.", 403);
  return user;
}

export function parseUserId(value: string): number {
  const id = Number(value);
  requireValue(Number.isInteger(id) && id > 0, "Ungültige Benutzer-ID.");
  return id;
}

export function parseEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  requireValue(
    email.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(email),
    "Bitte eine gültige E-Mail-Adresse angeben.",
  );
  return email;
}

export function parseRole(value: unknown): UserRole {
  requireValue(
    typeof value === "string" && USER_ROLES.includes(value as UserRole),
    "Ungültige Rolle.",
  );
  return value as UserRole;
}

export function parseAdminFlag(value: unknown): boolean {
  requireValue(typeof value === "boolean", "Ungültiger Admin-Status.");
  return value;
}

export function parseApprovedFlag(value: unknown): boolean {
  requireValue(typeof value === "boolean", "Ungültiger Freischaltungsstatus.");
  return value;
}

export function parseDoctorId(value: unknown): number | null {
  if (value === null) return null;
  const doctorId = Number(value);
  requireValue(
    Number.isInteger(doctorId) && doctorId > 0,
    "Ungültige Arzt-ID.",
  );
  requireValue(
    db
      .select({ id: doctors.id })
      .from(doctors)
      .where(eq(doctors.id, doctorId))
      .get(),
    "Arzt nicht gefunden.",
    404,
  );
  return doctorId;
}

export function hashAdminSetPassword(value: unknown): Promise<string> {
  const password = typeof value === "string" ? value : "";
  requireValue(
    password.length >= MIN_ADMIN_PASSWORD_LENGTH,
    `Das Passwort muss mindestens ${MIN_ADMIN_PASSWORD_LENGTH} Zeichen lang sein.`,
  );
  requireValue(
    Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES,
    "Das Passwort ist zu lang.",
  );
  return bcrypt.hash(password, 10);
}

export function selectAdminUser(userId: number) {
  return db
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
    .leftJoin(doctors, eq(users.doctorId, doctors.id))
    .where(eq(users.id, userId))
    .get();
}
