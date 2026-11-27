type DatabaseErrorLike = {
  code?: unknown;
  message?: unknown;
  name?: unknown;
};

/** Log enough database detail to diagnose server failures without logging booking data or credentials. */
export function logDatabaseFailure(operation: string, error: unknown): void {
  const value = (error && typeof error === "object" ? error : {}) as DatabaseErrorLike;
  const safeCode = typeof value.code === "string" && /^[A-Z0-9_-]{1,32}$/i.test(value.code)
    ? value.code
    : undefined;
  const safeName = typeof value.name === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value.name)
    ? value.name
    : undefined;
  const safeMessage = typeof value.message === "string"
    ? value.message
        .replace(/\b(?:sb_secret|sb_publishable)_[A-Za-z0-9_-]+/gi, "[redacted-key]")
        .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-token]")
        .replace(/\b[6-9]\d{9}\b/g, "[redacted-phone]")
        .replace(/\bpostgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted-database-url]")
        .slice(0, 400)
    : undefined;

  console.error("Database operation failed", {
    operation,
    ...(safeName ? { name: safeName } : {}),
    ...(safeCode ? { code: safeCode } : {}),
    ...(safeMessage ? { message: safeMessage } : {}),
  });
}
