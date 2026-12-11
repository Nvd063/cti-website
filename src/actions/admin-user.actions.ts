"use server";

import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";

import type {
  PoolConnection,
  RowDataPacket,
} from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  createAdminSchema,
  updateAdminSchema,
  resetAdminPasswordSchema,
} from "@/lib/validations/admin-user";

type ActionResult = {
  success: boolean;
  message: string;
};

class AdminUserError extends Error {}

async function logActivity(
  db: PoolConnection,
  adminId: string,
  action: string,
  entityId: string,
  description: string
) {
  await db.execute(
    `
      INSERT INTO ActivityLog (
        id,
        adminId,
        action,
        entity,
        entityId,
        description,
        createdAt
      )
      VALUES (?, ?, ?, 'AdminUser', ?, ?, NOW(3))
    `,
    [
      randomUUID(),
      adminId,
      action,
      entityId,
      description,
    ]
  );
}

async function runMutation(
  operation: (
    db: PoolConnection,
    currentAdminId: string
  ) => Promise<string>
): Promise<ActionResult> {
  const admin = await requireAdmin([
    "SUPER_ADMIN",
  ]);

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    // Serialize administrator management operations.
    const [admins] = await db.execute<RowDataPacket[]>(
      `
        SELECT id, role, isActive
        FROM AdminUser
        ORDER BY id
        FOR UPDATE
      `
    );

    const actor = admins.find(
      (item) => item.id === admin.id
    );

    if (
      !actor ||
      !actor.isActive ||
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new AdminUserError(
        "You are not authorized."
      );
    }

    const message = await operation(
      db,
      admin.id
    );

    await db.commit();

    revalidatePath("/admin/admin-users");
    revalidatePath("/admin/activity-logs");

    return {
      success: true,
      message,
    };
  } catch (error) {
    await db.rollback();

    if (error instanceof AdminUserError) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return {
        success: false,
        message: "This email is already registered.",
      };
    }

    console.error(
      "Admin user operation failed:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    return {
      success: false,
      message: "Unable to complete operation.",
    };
  } finally {
    db.release();
  }
}

export async function createAdminAction(
  input: unknown
): Promise<ActionResult> {
  await requireAdmin(["SUPER_ADMIN"]);

  const parsed =
    createAdminSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid administrator details.",
    };
  }

  const data = parsed.data;

  const passwordHash = await hash(
    data.password,
    12
  );

  return runMutation(async (db, adminId) => {
    const id = randomUUID();

    await db.execute(
      `
        INSERT INTO AdminUser (
          id,
          name,
          email,
          passwordHash,
          role,
          isActive,
          createdAt,
          updatedAt
        )
        VALUES (?, ?, ?, ?, ?, ?, NOW(3), NOW(3))
      `,
      [
        id,
        data.name,
        data.email,
        passwordHash,
        data.role,
        data.isActive ? 1 : 0,
      ]
    );

    await logActivity(
      db,
      adminId,
      "CREATE",
      id,
      `Created administrator: ${data.name} (${data.role})`
    );

    return "Administrator created successfully.";
  });
}

export async function updateAdminAction(
  input: unknown
): Promise<ActionResult> {
  await requireAdmin(["SUPER_ADMIN"]);

  const parsed =
    updateAdminSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid administrator details.",
    };
  }

  const data = parsed.data;

  return runMutation(async (db, adminId) => {
    const [rows] = await db.execute<RowDataPacket[]>(
      `
        SELECT id, name, email, role, isActive
        FROM AdminUser
        WHERE id = ?
        FOR UPDATE
      `,
      [data.id]
    );

    const existing = rows[0];

    if (!existing) {
      throw new AdminUserError(
        "Administrator not found."
      );
    }

    if (
      data.id === adminId &&
      (
        !data.isActive ||
        data.role !== "SUPER_ADMIN"
      )
    ) {
      throw new AdminUserError(
        "You cannot deactivate or downgrade your own account."
      );
    }

    const securityChanged =
      existing.role !== data.role ||
      Boolean(existing.isActive) !== data.isActive ||
      existing.email !== data.email;

    await db.execute(
      `
        UPDATE AdminUser
        SET
          name = ?,
          email = ?,
          role = ?,
          isActive = ?,
          updatedAt = NOW(3)
        WHERE id = ?
      `,
      [
        data.name,
        data.email,
        data.role,
        data.isActive ? 1 : 0,
        data.id,
      ]
    );

    if (securityChanged) {
      await db.execute(
        `
          DELETE FROM AdminSession
          WHERE adminId = ?
        `,
        [data.id]
      );
    }

    await logActivity(
      db,
      adminId,
      "UPDATE",
      data.id,
      `Updated administrator: ${data.name}. Role: ${existing.role} → ${data.role}. Status: ${data.isActive ? "Active" : "Inactive"}`
    );

    return "Administrator updated successfully.";
  });
}

export async function resetAdminPasswordAction(
  input: unknown
): Promise<ActionResult> {
  await requireAdmin(["SUPER_ADMIN"]);

  const parsed =
    resetAdminPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid password.",
    };
  }

  const data = parsed.data;

  const passwordHash = await hash(
    data.password,
    12
  );

  return runMutation(async (db, adminId) => {
    const [rows] = await db.execute<RowDataPacket[]>(
      `
        SELECT id, name
        FROM AdminUser
        WHERE id = ?
        FOR UPDATE
      `,
      [data.id]
    );

    if (!rows.length) {
      throw new AdminUserError(
        "Administrator not found."
      );
    }

    await db.execute(
      `
        UPDATE AdminUser
        SET
          passwordHash = ?,
          updatedAt = NOW(3)
        WHERE id = ?
      `,
      [passwordHash, data.id]
    );

    await db.execute(
      `
        DELETE FROM AdminSession
        WHERE adminId = ?
      `,
      [data.id]
    );

    await logActivity(
      db,
      adminId,
      "RESET_PASSWORD",
      data.id,
      `Reset password for administrator: ${rows[0].name}`
    );

    return "Password reset successfully. Existing sessions revoked.";
  });
}