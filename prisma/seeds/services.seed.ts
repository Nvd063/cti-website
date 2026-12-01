import type { Prisma } from "../../src/generated/prisma/client";
import { services } from "../../src/data/services";

export async function seedServices(db: Prisma.TransactionClient) {
  for (const service of services) {
    const { solutions, ...data } = service;

    await db.service.upsert({
      where: { id: service.id },
      update: {},
      create: data,
    });

    for (const [index, solution] of solutions.entries()) {
      await db.solution.upsert({
        where: { id: solution.id },
        update: {},
        create: {
          ...solution,
          serviceId: service.id,
          sortOrder: index + 1,
          isVisible: true,
        },
      });
    }
  }

  console.log("Services and solutions seeded.");
}