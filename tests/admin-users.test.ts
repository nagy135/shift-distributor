import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "../src/lib/db";
import { doctors, users } from "../src/lib/db/schema";
import { signAccessToken } from "../src/lib/auth";
import * as adminUsers from "../src/app/api/admin/users/route";
import * as adminUser from "../src/app/api/admin/users/[id]/route";
import * as adminPassword from "../src/app/api/admin/users/[id]/password/route";
import * as register from "../src/app/api/auth/register/route";
import * as login from "../src/app/api/auth/login/route";
import { getUserFromAuthHeader } from "../src/lib/authz";
import { notifyAdminsOfPendingRegistration } from "../src/lib/server/registration-emails";

const require = createRequire(import.meta.url);
require("../scripts/migrate.cjs").migrateDatabase(db.$client);
process.env.JWT_SECRET = "isolated-test-secret-never-used-in-production";
const mockMailFolder = mkdtempSync(join(tmpdir(), "shift-distributor-mail-"));
process.env.MOCK_EMAIL_FOLDER = mockMailFolder;
process.env.APP_URL = "https://roster.example.invalid/";
test.after(() => rmSync(mockMailFolder, { recursive: true, force: true }));

const doctor = db
  .insert(doctors)
  .values({ name: "Dr. Test" })
  .returning()
  .get()!;
const admin = db
  .insert(users)
  .values({
    email: "admin@example.invalid",
    passwordHash: "unused",
    admin: true,
    approved: true,
  })
  .returning()
  .get()!;
const planner = db
  .insert(users)
  .values({
    email: "planner@example.invalid",
    passwordHash: "unused",
    role: "shift_assigner",
    approved: true,
  })
  .returning()
  .get()!;

function request(
  path: string,
  user: { id: number; email: string },
  method = "GET",
  body?: unknown,
) {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: {
      authorization: `Bearer ${signAccessToken(user)}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const params = (id: number) => ({
  params: Promise.resolve({ id: String(id) }),
});

function anonymous(path: string, body: unknown) {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("self-registration creates a locked account until an admin approves it", async () => {
  const response = await register.POST(
    anonymous("/api/auth/register", {
      email: "Pending@Example.invalid",
      password: "secret-pw",
    }),
  );
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { pendingApproval: true });

  const pending = db
    .select()
    .from(users)
    .where(eq(users.email, "pending@example.invalid"))
    .get()!;
  assert.equal(pending.approved, false);
  assert.equal(pending.admin, false);
  assert.equal(pending.role, "doctor");

  const blockedLogin = await login.POST(
    anonymous("/api/auth/login", {
      email: "pending@example.invalid",
      password: "secret-pw",
    }),
  );
  assert.equal(blockedLogin.status, 403);
  assert.equal((await blockedLogin.json()).code, "PENDING_APPROVAL");

  const token = `Bearer ${signAccessToken(pending)}`;
  assert.equal(await getUserFromAuthHeader(token), null);

  const listed = await (
    await adminUsers.GET(request("/api/admin/users", admin))
  ).json();
  assert.equal(
    listed.find((row: { id: number }) => row.id === pending.id).approved,
    false,
  );

  const approved = await adminUser.PATCH(
    request(`/api/admin/users/${pending.id}`, admin, "PATCH", {
      approved: true,
    }),
    params(pending.id),
  );
  assert.equal(approved.status, 200);
  assert.equal((await approved.json()).approved, true);
  assert.equal((await getUserFromAuthHeader(token))?.id, pending.id);
});

test("registration rejects short passwords and duplicate emails", async () => {
  const short = await register.POST(
    anonymous("/api/auth/register", {
      email: "short@example.invalid",
      password: "1234567",
    }),
  );
  assert.equal(short.status, 400);

  const duplicate = await register.POST(
    anonymous("/api/auth/register", {
      email: "ADMIN@example.invalid",
      password: "long-enough",
    }),
  );
  assert.equal(duplicate.status, 409);
});

test("approved admins are emailed about pending registrations", async () => {
  db.insert(users)
    .values({
      email: "unapproved-admin@example.invalid",
      passwordHash: "unused",
      admin: true,
    })
    .run();
  const folder = join(mockMailFolder, "admin-notifications");
  rmSync(folder, { recursive: true, force: true });

  await notifyAdminsOfPendingRegistration("newcomer@example.invalid");

  const files = readdirSync(folder);
  assert.equal(files.length, 1);
  assert.match(files[0], /admin@example\.invalid\.md$/);
  const mail = readFileSync(join(folder, files[0]), "utf8");
  assert.match(mail, /To: admin@example\.invalid/);
  assert.match(mail, /newcomer@example\.invalid/);
  assert.match(mail, /https:\/\/roster\.example\.invalid\/admin\/users/);
});

test("admins create accounts with role, doctor link and a usable password", async () => {
  const response = await adminUsers.POST(
    request("/api/admin/users", admin, "POST", {
      email: "  New.Doctor@Example.invalid ",
      password: "start1",
      role: "doctor",
      admin: false,
      doctorId: doctor.id,
    }),
  );
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.email, "new.doctor@example.invalid");
  assert.equal(created.role, "doctor");
  assert.equal(created.admin, false);
  assert.equal(created.doctorId, doctor.id);
  assert.equal(created.doctorName, "Dr. Test");
  assert.equal("passwordHash" in created, false);

  const stored = db.select().from(users).where(eq(users.id, created.id)).get()!;
  assert.equal(await bcrypt.compare("start1", stored.passwordHash), true);

  const duplicate = await adminUsers.POST(
    request("/api/admin/users", admin, "POST", {
      email: "new.doctor@example.invalid",
      password: "another",
    }),
  );
  assert.equal(duplicate.status, 409);
});

test("account creation validates input and defaults to an unlinked doctor", async () => {
  for (const [body, status] of [
    [{ email: "not-an-email", password: "start1" }, 400],
    [{ email: "short@example.invalid", password: "12345" }, 400],
    [{ email: "long@example.invalid", password: "x".repeat(73) }, 400],
    [{ email: "role@example.invalid", password: "start1", role: "boss" }, 400],
    [{ email: "flag@example.invalid", password: "start1", admin: "yes" }, 400],
    [{ email: "doc@example.invalid", password: "start1", doctorId: 9999 }, 404],
  ] as const) {
    const response = await adminUsers.POST(
      request("/api/admin/users", admin, "POST", body),
    );
    assert.equal(response.status, status, JSON.stringify(body));
  }

  const response = await adminUsers.POST(
    request("/api/admin/users", admin, "POST", {
      email: "defaults@example.invalid",
      password: "start1",
    }),
  );
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.role, "doctor");
  assert.equal(created.admin, false);
  assert.equal(created.doctorId, null);
});

test("admins can override a forgotten password", async () => {
  const target = db
    .insert(users)
    .values({
      email: "forgot@example.invalid",
      passwordHash: await bcrypt.hash("old-password", 4),
    })
    .returning()
    .get()!;

  const tooShort = await adminPassword.PUT(
    request(`/api/admin/users/${target.id}/password`, admin, "PUT", {
      password: "123",
    }),
    params(target.id),
  );
  assert.equal(tooShort.status, 400);

  const response = await adminPassword.PUT(
    request(`/api/admin/users/${target.id}/password`, admin, "PUT", {
      password: "temp12",
    }),
    params(target.id),
  );
  assert.equal(response.status, 200);
  const stored = db.select().from(users).where(eq(users.id, target.id)).get()!;
  assert.equal(await bcrypt.compare("temp12", stored.passwordHash), true);
  assert.equal(
    await bcrypt.compare("old-password", stored.passwordHash),
    false,
  );

  const missing = await adminPassword.PUT(
    request("/api/admin/users/99999/password", admin, "PUT", {
      password: "temp12",
    }),
    params(99999),
  );
  assert.equal(missing.status, 404);
});

test("non-admins cannot list, create, update, delete or reset passwords", async () => {
  const responses = [
    await adminUsers.GET(request("/api/admin/users", planner)),
    await adminUsers.POST(
      request("/api/admin/users", planner, "POST", {
        email: "sneaky@example.invalid",
        password: "start1",
        admin: true,
      }),
    ),
    await adminUser.PATCH(
      request(`/api/admin/users/${planner.id}`, planner, "PATCH", {
        admin: true,
      }),
      params(planner.id),
    ),
    await adminUser.DELETE(
      request(`/api/admin/users/${admin.id}`, planner, "DELETE"),
      params(admin.id),
    ),
    await adminPassword.PUT(
      request(`/api/admin/users/${admin.id}/password`, planner, "PUT", {
        password: "hijack",
      }),
      params(admin.id),
    ),
  ];
  assert.deepEqual(
    responses.map((response) => response.status),
    [403, 403, 403, 403, 403],
  );
  assert.equal(
    db
      .select()
      .from(users)
      .where(eq(users.email, "sneaky@example.invalid"))
      .get(),
    undefined,
  );

  const anonymous = await adminUsers.GET(
    new NextRequest("http://localhost/api/admin/users"),
  );
  assert.equal(anonymous.status, 401);
});

test("admin updates still validate role and doctor links", async () => {
  const ok = await adminUser.PATCH(
    request(`/api/admin/users/${planner.id}`, admin, "PATCH", {
      role: "secretary",
      doctorId: doctor.id,
    }),
    params(planner.id),
  );
  assert.equal(ok.status, 200);
  const updated = await ok.json();
  assert.equal(updated.role, "secretary");
  assert.equal(updated.doctorName, "Dr. Test");

  const badRole = await adminUser.PATCH(
    request(`/api/admin/users/${planner.id}`, admin, "PATCH", { role: "x" }),
    params(planner.id),
  );
  assert.equal(badRole.status, 400);

  const empty = await adminUser.PATCH(
    request(`/api/admin/users/${planner.id}`, admin, "PATCH", {}),
    params(planner.id),
  );
  assert.equal(empty.status, 400);
});
