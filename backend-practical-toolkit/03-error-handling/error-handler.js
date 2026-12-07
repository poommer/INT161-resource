/** Express async wrapper. Useful with Express 4; also works with Express 5. */
export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    Error.captureStackTrace?.(this, AppError);
  }
}

/** Place after all application routes. */
export function notFoundHandler(req, res, next) {
  const error = new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404);
  next(error);
}

/** Place last in the Express middleware stack. */
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const candidateStatus = error.statusCode ?? error.status;
  const statusCode = Number.isInteger(candidateStatus) && candidateStatus >= 400 && candidateStatus <= 599
    ? candidateStatus
    : 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({
    message: statusCode >= 500 ? "Internal Server Error" : error.message,
  });
}

/* Express setup example:
app.use(express.json());
app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(prismaErrorHandler(Prisma)); // import from your generated Prisma Client
app.use(errorHandler);
*/
