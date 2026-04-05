import { db } from "../db/pg";
import { roles } from "../db/pg/models/role";
import { isNull, or, eq, sql } from "drizzle-orm";

/** Validates an ISO 639-1 language code (exactly 2 alpha chars). */
export function validateLangCode(code: string): boolean {
  return /^[A-Z]{2}$/.test(code.toUpperCase());
}

/** Normalizes and validates a lang code; returns uppercased string or null. */
export function normalizeLangCode(code: string): string | null {
  const upper = code.trim().toUpperCase();
  return validateLangCode(upper) ? upper : null;
}

/** Looks up a role by name that is accessible to the given user (global or owned). */
export async function findAccessibleRole(roleName: string, userId: number) {
  return db.query.roles.findFirst({
    where: (r, helpers) =>
      helpers.and(
        helpers.eq(helpers.sql`lower(${r.name})`, roleName.toLowerCase()),
        or(isNull(r.owner_id), eq(r.owner_id, userId))
      ),
  });
}
