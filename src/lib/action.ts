import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { Forbidden } from "./auth";
import { RateLimited } from "./rate-limit";

export type Result<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; error: string; fields?: Record<string, string> };

/** An error whose message is safe and useful to show to the person. */
export class UserError extends Error {
  constructor(message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

/** Runs a mutation and turns failures into messages; unknown errors are logged, not leaked. */
export async function run<T>(fn: () => Promise<T>, message?: string): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn(), message };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const i of e.issues) fields[i.path.join(".")] ??= i.message;
      return { ok: false, error: Object.values(fields)[0] ?? "Check the form and try again.", fields };
    }
    if (e instanceof UserError) return { ok: false, error: e.message, fields: e.fields };
    if (e instanceof Forbidden || e instanceof RateLimited) return { ok: false, error: e.message };
    console.error("[action]", e);
    return { ok: false, error: "That did not go through. Try again in a moment." };
  }
}
