
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";

import type {
  PoolConnection,
  RowDataPacket,
} from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  serviceSchema,
  solutionSchema,
  deleteServiceSchema,
  deleteSolutionSchema,
} from "@/lib/validations/service";

interface ActionResult {
  success: boolean;
  message: string;
  requiresConfirmation?: boolean;
}

interface OrderRow extends RowDataPacket {
  id: string;
  name: string;
  sortOrder: number;
}

type Table = "Service" | "Solution";

function refreshServices() {
  updateTag("public-services");  
  revalidatePath("/admin/services");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath("/services/[slug]", "page");
}

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 140) || "item"
  );
}

async function uniqueSlug(
  db: PoolConnection,
  table: Table,
  name: string,
  serviceId?: string
) {
  const base = slugify(name);

  let slug = base;
  let suffix = 2;

  while (true) {
    const [rows] = await db.execute<RowDataPacket[]>(
      table === "Service"
        ? "SELECT id FROM Service WHERE slug = ? LIMIT 1"
        : `SELECT id FROM Solution
           WHERE slug = ? AND serviceId = ?
           LIMIT 1`,
      table === "Service"
        ? [slug]
        : [slug, serviceId ?? ""]
    );

    if (!rows.length) return slug;

    slug = `${base}-${suffix++}`;
  }
}

async function getOrderedRows(
  db: PoolConnection,
  table: Table,
  serviceId?: string
) {
  const [rows] = await db.execute<OrderRow[]>(
    table === "Service"
      ? `SELECT id, name, sortOrder
         FROM Service
         ORDER BY sortOrder, name, id
         FOR UPDATE`
      : `SELECT id, title AS name, sortOrder
         FROM Solution
         WHERE serviceId = ?
         ORDER BY sortOrder, title, id
         FOR UPDATE`,
    table === "Service"
      ? []
      : [serviceId ?? ""]
  );

  return rows;
}

async function normalizeOrder(
  db: PoolConnection,
  table: Table,
  rows: OrderRow[],
  skipId?: string
) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    if (
      row.id === skipId ||
      Number(row.sortOrder) === i + 1
    ) {
      continue;
    }

    await db.execute(
      `UPDATE ${table}
       SET sortOrder = ?, updatedAt = NOW(3)
       WHERE id = ?`,
      [i + 1, row.id]
    );
  }
}

async function prepareOrder(
  db: PoolConnection,
  table: Table,
  rows: OrderRow[],
  id: string,
  name: string,
  requestedOrder: number,
  confirmShift: boolean
) {
  const current = rows.find((row) => row.id === id);

  const others = rows.filter((row) => row.id !== id);

  const position = Math.max(
    1,
    Math.min(requestedOrder, others.length + 1)
  );

  const occupied = others.filter(
    (row) => Number(row.sortOrder) === position
  );

  const changed =
    !current ||
    Number(current.sortOrder) !== position;

  if (changed && occupied.length && !confirmShift) {
    return {
      position,
      confirmation:
        `Position ${position} is already occupied by ` +
        `${occupied.map((row) => row.name).join(", ")}.\n\n` +
        "Move the affected items and continue?",
    };
  }

  others.splice(position - 1, 0, {
    id,
    name,
    sortOrder: position,
  } as OrderRow);

  await normalizeOrder(db, table, others, id);

  return {
    position,
    confirmation: "",
  };
}

async function activityLog(
  db: PoolConnection,
  adminId: string,
  action: string,
  entity: string,
  entityId: string,
  description: string
) {
  await db.execute(
    `INSERT INTO ActivityLog (
      id, adminId, action, entity,
      entityId, description, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, NOW(3))`,
    [
      randomUUID(),
      adminId,
      action,
      entity,
      entityId,
      description,
    ]
  );
}

// CREATE / UPDATE SERVICE

export async function saveServiceAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = serviceSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid service information.",
    };
  }

  const data = parsed.data;
  const id = data.id ?? randomUUID();

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const rows = await getOrderedRows(db, "Service");

    if (data.id && !rows.some((row) => row.id === id)) {
      await db.rollback();

      return {
        success: false,
        message: "Service not found.",
      };
    }

    const [duplicates] =
      await db.execute<RowDataPacket[]>(
        `SELECT id FROM Service
         WHERE name = ? AND id <> ?
         LIMIT 1`,
        [data.name, id]
      );

    if (duplicates.length) {
      await db.rollback();

      return {
        success: false,
        message: "A service with this name already exists.",
      };
    }

    const order = await prepareOrder(
      db,
      "Service",
      rows,
      id,
      data.name,
      data.sortOrder,
      data.confirmShift
    );

    if (order.confirmation) {
      await db.rollback();

      return {
        success: false,
        requiresConfirmation: true,
        message: order.confirmation,
      };
    }

    const values = [
      data.name,
      data.title,
      data.description,
      data.image,
      data.category || null,

      data.heroTitle || null,
      data.heroImage || null,
      data.heroDescription || null,

      data.overviewTitle || null,
      data.overview || null,

      data.featured ? 1 : 0,
      data.status,
      order.position,

      data.seoTitle || null,
      data.seoDescription || null,
    ];

    if (data.id) {
      await db.execute(
        `UPDATE Service SET
          name = ?,
          title = ?,
          description = ?,
          image = ?,
          category = ?,
          heroTitle = ?,
          heroImage = ?,
          heroDescription = ?,
          overviewTitle = ?,
          overview = ?,
          featured = ?,
          status = ?,
          sortOrder = ?,
          seoTitle = ?,
          seoDescription = ?,
          updatedAt = NOW(3)
         WHERE id = ?`,
        [...values, id]
      );
    } else {
      const slug = await uniqueSlug(
        db,
        "Service",
        data.name
      );

      await db.execute(
        `INSERT INTO Service (
          id, slug,
          name, title, description, image,
          category, heroTitle, heroImage,
          heroDescription, overviewTitle,
          overview, featured, status,
          sortOrder, seoTitle, seoDescription,
          createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?,
          NOW(3), NOW(3)
        )`,
        [id, slug, ...values]
      );
    }

    await activityLog(
      db,
      admin.id,
      data.id ? "UPDATE" : "CREATE",
      "Service",
      id,
      `Saved service: ${data.name}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();
    console.error("Service save failed:", error);

    return {
      success: false,
      message: "Unable to save service.",
    };
  } finally {
    db.release();
  }

  refreshServices();

  return {
    success: true,
    message: data.id
      ? "Service updated successfully."
      : "Service created successfully.",
  };
}

// CREATE / UPDATE SUBSERVICE

export async function saveSolutionAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = solutionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid subservice information.",
    };
  }

  const data = parsed.data;
  const id = data.id ?? randomUUID();

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const [parent] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM Service WHERE id = ? FOR UPDATE",
      [data.serviceId]
    );

    if (!parent.length) {
      await db.rollback();

      return {
        success: false,
        message: "Parent service not found.",
      };
    }

    const rows = await getOrderedRows(
      db,
      "Solution",
      data.serviceId
    );

    if (data.id && !rows.some((row) => row.id === id)) {
      await db.rollback();

      return {
        success: false,
        message: "Subservice not found.",
      };
    }

    if (
      rows.some(
        (row) =>
          row.id !== id &&
          row.name.trim().toLowerCase() ===
            data.title.toLowerCase()
      )
    ) {
      await db.rollback();

      return {
        success: false,
        message: "A subservice with this name already exists.",
      };
    }

    const order = await prepareOrder(
      db,
      "Solution",
      rows,
      id,
      data.title,
      data.sortOrder,
      data.confirmShift
    );

    if (order.confirmation) {
      await db.rollback();

      return {
        success: false,
        requiresConfirmation: true,
        message: order.confirmation,
      };
    }

    const values = [
      data.title,
      data.image || null,
      data.description || null,
      data.whatsappMessage || null,
      data.isVisible ? 1 : 0,
      order.position,
    ];

    if (data.id) {
      await db.execute(
        `UPDATE Solution SET
          title = ?,
          image = ?,
          description = ?,
          whatsappMessage = ?,
          isVisible = ?,
          sortOrder = ?,
          updatedAt = NOW(3)
         WHERE id = ? AND serviceId = ?`,
        [...values, id, data.serviceId]
      );
    } else {
      const slug = await uniqueSlug(
        db,
        "Solution",
        data.title,
        data.serviceId
      );

      await db.execute(
        `INSERT INTO Solution (
          id, serviceId, slug, title,
          image, description, whatsappMessage,
          isVisible, sortOrder,
          createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          NOW(3), NOW(3)
        )`,
        [id, data.serviceId, slug, ...values]
      );
    }

    await activityLog(
      db,
      admin.id,
      data.id ? "UPDATE" : "CREATE",
      "Solution",
      id,
      `Saved subservice: ${data.title}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();
    console.error("Subservice save failed:", error);

    return {
      success: false,
      message: "Unable to save subservice.",
    };
  } finally {
    db.release();
  }

  refreshServices();

  return {
    success: true,
    message: "Subservice saved successfully.",
  };
}

// DELETE SUBSERVICE

export async function deleteSolutionAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = deleteSolutionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid subservice.",
    };
  }

  const { id, serviceId } = parsed.data;
  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    await db.execute(
      "SELECT id FROM Service WHERE id = ? FOR UPDATE",
      [serviceId]
    );

    const rows = await getOrderedRows(
      db,
      "Solution",
      serviceId
    );

    const solution = rows.find((row) => row.id === id);

    if (!solution) {
      await db.rollback();

      return {
        success: false,
        message: "Subservice not found.",
      };
    }

    await db.execute(
      "DELETE FROM Solution WHERE id = ? AND serviceId = ?",
      [id, serviceId]
    );

    await normalizeOrder(
      db,
      "Solution",
      rows.filter((row) => row.id !== id)
    );

    await activityLog(
      db,
      admin.id,
      "DELETE",
      "Solution",
      id,
      `Deleted subservice: ${solution.name}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();
    console.error("Subservice deletion failed:", error);

    return {
      success: false,
      message: "Unable to delete subservice.",
    };
  } finally {
    db.release();
  }

  refreshServices();

  return {
    success: true,
    message: "Subservice deleted successfully.",
  };
}

// TRANSFER SUBSERVICES AND DELETE SERVICE

export async function deleteServiceAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = deleteServiceSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid service information.",
    };
  }

  const { id, targetServiceId } = parsed.data;

  const db = await getDb().getConnection();

  let movedCount = 0;

  try {
    await db.beginTransaction();

    const services = await getOrderedRows(db, "Service");

    const service = services.find((row) => row.id === id);

    if (!service) {
      await db.rollback();

      return {
        success: false,
        message: "Service not found.",
      };
    }

    const solutions = await getOrderedRows(
      db,
      "Solution",
      id
    );

    if (solutions.length > 0) {
      if (
        !targetServiceId ||
        targetServiceId === id ||
        !services.some((row) => row.id === targetServiceId)
      ) {
        await db.rollback();

        return {
          success: false,
          message: "Select another service to transfer subservices.",
        };
      }

      const [target] = await db.execute<RowDataPacket[]>(
        "SELECT status FROM Service WHERE id = ? FOR UPDATE",
        [targetServiceId]
      );

      if (target[0]?.status !== "PUBLISHED") {
        await db.rollback();

        return {
          success: false,
          message: "Select a published destination service.",
        };
      }

      const targetSolutions = await getOrderedRows(
        db,
        "Solution",
        targetServiceId
      );

      await normalizeOrder(
        db,
        "Solution",
        targetSolutions
      );

      let nextOrder = targetSolutions.length + 1;

      for (const solution of solutions) {
        const slug = await uniqueSlug(
          db,
          "Solution",
          solution.name,
          targetServiceId
        );

        await db.execute(
          `UPDATE Solution SET
            serviceId = ?,
            slug = ?,
            sortOrder = ?,
            updatedAt = NOW(3)
           WHERE id = ? AND serviceId = ?`,
          [
            targetServiceId,
            slug,
            nextOrder++,
            solution.id,
            id,
          ]
        );

        movedCount++;
      }
    }

    await db.execute(
      "DELETE FROM Service WHERE id = ?",
      [id]
    );

    await normalizeOrder(
      db,
      "Service",
      services.filter((row) => row.id !== id)
    );

    await activityLog(
      db,
      admin.id,
      "DELETE",
      "Service",
      id,
      `Deleted ${service.name}; transferred ${movedCount} subservices.`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();
    console.error("Service deletion failed:", error);

    return {
      success: false,
      message: "Unable to transfer and delete service.",
    };
  } finally {
    db.release();
  }

  refreshServices();

  return {
    success: true,
    message: movedCount
      ? `${movedCount} subservices transferred. Service deleted successfully.`
      : "Service deleted successfully.",
  };
}
