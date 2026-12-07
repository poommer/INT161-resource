/**
 * Generic Prisma CRUD service.
 * Usage: const userService = createCrudService(prisma.user);
 * Assumption: the model has a unique field named `id`.
 */
export function createCrudService(model, idField = "id") {
  if (!model) {
    throw new TypeError("A Prisma model delegate is required.");
  }

  const byId = (id) => ({ [idField]: id });

  return {
    // READ: get many records. Supports Prisma findMany args (where, orderBy, include, select, etc.).
    findAll(args = {}) {
      return model.findMany(args);
    },

    // READ: get one record. Returns null when not found.
    findById(id, args = {}) {
      return model.findUnique({
        ...args,
        where: byId(id),
      });
    },

    // CREATE: create one record.
    create(data, args = {}) {
      return model.create({
        ...args,
        data,
      });
    },

    // UPDATE: throws Prisma P2025 when the record does not exist.
    update(id, data, args = {}) {
      return model.update({
        ...args,
        where: byId(id),
        data,
      });
    },

    // DELETE: throws Prisma P2025 when the record does not exist.
    remove(id, args = {}) {
      return model.delete({
        ...args,
        where: byId(id),
      });
    },
  };
}

/* Example:
import { prisma } from "../lib/prisma.js";
const userService = createCrudService(prisma.user);

const users = await userService.findAll({ orderBy: { id: "asc" } });
const user = await userService.findById(1);
const created = await userService.create({ name: "Poom", email: "poom@example.com" });
const updated = await userService.update(1, { name: "New name" });
await userService.remove(1);
*/
