/**
 * Express validation middleware examples using plain JavaScript.
 * Adapt the fields/rules to match the exam's request body and Prisma schema.
 */

export function validateCreateUser(req, res, next) {
  const errors = [];
  const body = req.body ?? {};

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!name) errors.push({ field: "name", message: "name is required and must be a string." });
  if (!email) {
    errors.push({ field: "email", message: "email is required and must be a string." });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({ field: "email", message: "email format is invalid." });
  }

  let age;
  if (body.age !== undefined && body.age !== null && body.age !== "") {
    if (!Number.isInteger(body.age) || body.age < 0 || body.age > 150) {
      errors.push({ field: "age", message: "age must be an integer between 0 and 150." });
    } else {
      age = body.age;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      message: "Validation failed.",
      errors,
    });
  }

  // Use only validated values in the controller/service, not the raw req.body.
  req.validatedBody = {
    name,
    email,
    ...(age !== undefined ? { age } : {}),
  };

  return next();
}

/** Validate a numeric route parameter such as /users/:id. */
export function validateNumericId(paramName = "id") {
  return (req, res, next) => {
    const rawValue = req.params?.[paramName];
    const id = Number(rawValue);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({
        message: `${paramName} must be a positive integer.`,
      });
    }

    req.validatedParams = {
      ...(req.validatedParams ?? {}),
      [paramName]: id,
    };

    return next();
  };
}

/** Validate pagination query values and expose parsed numbers on req.pagination. */
export function validatePaginationQuery({ defaultPage = 1, defaultLimit = 10, maxLimit = 100 } = {}) {
  return (req, res, next) => {
    const parsePositiveInt = (value, fallback, field, max = Number.MAX_SAFE_INTEGER) => {
      if (value === undefined || value === "") return fallback;
      const number = Number(value);
      if (!Number.isSafeInteger(number) || number < 1) {
        const error = new Error(`${field} must be a positive integer.`);
        error.statusCode = 400;
        throw error;
      }
      return Math.min(number, max);
    };

    try {
      req.pagination = {
        page: parsePositiveInt(req.query?.page, defaultPage, "page"),
        limit: parsePositiveInt(req.query?.limit, defaultLimit, "limit", maxLimit),
      };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/* Route example:
router.post("/users", validateCreateUser, asyncHandler(async (req, res) => {
  const user = await prisma.user.create({ data: req.validatedBody });
  res.status(201).json({ data: user });
}));

router.get("/users/:id", validateNumericId(), asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.validatedParams.id }
  });
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json({ data: user });
}));
*/
