/**
 * Build a safe Prisma text-search condition from an allowlist of scalar string fields.
 * Never take field names directly from req.query or req.body.
 */
export function buildSearchWhere(search, fields = []) {
  const keyword = typeof search === "string" ? search.trim() : "";
  const searchableFields = fields.filter(
    (field) => typeof field === "string" && field.trim().length > 0
  );

  if (!keyword || searchableFields.length === 0) {
    return {};
  }

  return {
    OR: searchableFields.map((field) => ({
      [field]: { contains: keyword },
    })),
  };
}

/**
 * Combine independent where objects without accidentally overwriting OR/AND.
 * Prisma ANDs fields at the same level, but two objects with the same key
 * (such as OR) would overwrite each other when spread together.
 */
export function combineWhere(...conditions) {
  const validConditions = conditions.filter(
    (condition) =>
      condition &&
      typeof condition === "object" &&
      !Array.isArray(condition) &&
      Object.keys(condition).length > 0
  );

  if (validConditions.length === 0) return {};
  if (validConditions.length === 1) return validConditions[0];

  return { AND: validConditions };
}

/* Example:
const where = combineWhere(
  buildSearchWhere(req.query.search, ["name", "email", "phone"]),
  { status: "ACTIVE" }
);
const users = await prisma.user.findMany({ where });
*/
