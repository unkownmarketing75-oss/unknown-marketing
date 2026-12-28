/** An error whose message is safe and useful to show to staff. */
export class UserError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

const MIGRATE =
  "The database needs an update before this works: run supabase/schema.sql on it (see README).";

/** Turn "missing table/column" database errors into an instruction. */
export function explainDbError(error: unknown): unknown {
  const code = (error as { code?: string })?.code;
  return code === "42P01" || code === "42703" ? new UserError(MIGRATE, 503) : error;
}
