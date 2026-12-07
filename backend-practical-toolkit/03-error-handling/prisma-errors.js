/**
 * Convert common Prisma Client known request errors to HTTP responses.
 * Pass the Prisma namespace from the SAME generated client used by your app
 * for strict instanceof checking. If omitted, known error codes are matched.
 */
const PRISMA_ERROR_MAP = {
  P2000: { statusCode: 400, message: "A value is too long for the database field." },
  P2002: { statusCode: 409, message: "A record with this unique value already exists." },
  P2003: { statusCode: 400, message: "A related record reference is invalid." },
  P2025: { statusCode: 404, message: "The requested record was not found." },
};

export function prismaErrorHandler(PrismaNamespace) {
  return function handlePrismaError(error, req, res, next) {
    const KnownRequestError = PrismaNamespace?.PrismaClientKnownRequestError;
    const hasKnownPrismaCode = typeof error?.code === "string" &&
      Object.hasOwn(PRISMA_ERROR_MAP, error.code);

    const isKnownPrismaError = KnownRequestError
      ? error instanceof KnownRequestError
      : hasKnownPrismaCode;

    if (!isKnownPrismaError) return next(error);

    const mapped = PRISMA_ERROR_MAP[error.code];
    if (!mapped) return next(error);

    return res.status(mapped.statusCode).json({
      message: mapped.message,
      code: error.code,
    });
  };
}

/* Prisma 6 example:
import { Prisma } from "@prisma/client";
app.use(prismaErrorHandler(Prisma));

Prisma 7 with a custom generator output:
import { Prisma } from "../generated/prisma/client"; // use your actual generated path
app.use(prismaErrorHandler(Prisma));

If your project does not expose the Prisma namespace, you can use:
app.use(prismaErrorHandler());
*/
