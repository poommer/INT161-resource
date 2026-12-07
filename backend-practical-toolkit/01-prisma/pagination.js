/**
 * Offset pagination helpers for Prisma.
 * `model` is a Prisma model delegate, for example prisma.user.
 */
function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function positiveInteger(value, fallback, fieldName, max = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === null || value === "") return fallback;

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    throw badRequest(`${fieldName} must be a positive integer.`);
  }

  return Math.min(number, max);
}

export function parsePagination(query = {}, options = {}) {
  const defaultPage = options.defaultPage ?? 1;
  const defaultLimit = options.defaultLimit ?? 10;
  const maxLimit = options.maxLimit ?? 100;

  const page = positiveInteger(query.page, defaultPage, "page");
  const limit = positiveInteger(query.limit, defaultLimit, "limit", maxLimit);
  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(skip)) {
    throw badRequest("Requested page is too large.");
  }

  return { page, limit, skip };
}

/** Build orderBy from a field allowlist to prevent arbitrary field sorting. */
export function buildOrderBy(query = {}, allowedFields = ["id"], defaultField = "id") {
  const sortBy = query.sortBy || defaultField;
  const sortOrder = query.sortOrder || "asc";

  if (!allowedFields.includes(sortBy)) {
    throw badRequest(`sortBy must be one of: ${allowedFields.join(", ")}.`);
  }

  if (sortOrder !== "asc" && sortOrder !== "desc") {
    throw badRequest('sortOrder must be "asc" or "desc".');
  }

  return { [sortBy]: sortOrder };
}

/**
 * Run findMany + count with the same where condition.
 * Pass either `select` OR `include`, not both at the same level.
 */
export async function paginate({
  prisma,
  model,
  query = {},
  where = {},
  allowedSortFields = ["id"],
  defaultSortField = "id",
  select,
  include,
}) {
  if (!prisma || typeof prisma.$transaction !== "function") {
    throw new TypeError("A Prisma Client instance is required.");
  }
  if (!model || typeof model.findMany !== "function" || typeof model.count !== "function") {
    throw new TypeError("A Prisma model delegate with findMany() and count() is required.");
  }
  if (select && include) {
    throw badRequest("Use select or include, not both at the same query level.");
  }

  const { page, limit, skip } = parsePagination(query);
  const orderBy = buildOrderBy(query, allowedSortFields, defaultSortField);
  const findManyArgs = { where, skip, take: limit, orderBy };

  if (select) findManyArgs.select = select;
  if (include) findManyArgs.include = include;

  const [data, totalItems] = await prisma.$transaction([
    model.findMany(findManyArgs),
    model.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

/* Example:
const result = await paginate({
  prisma,
  model: prisma.user,
  query: req.query,
  where,
  allowedSortFields: ["id", "name", "createdAt"],
  defaultSortField: "id",
});
res.json(result);
*/
