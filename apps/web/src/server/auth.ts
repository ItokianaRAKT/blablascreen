import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as schema from "./schema";

const { BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

const google =
  GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
    ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
    : undefined;

/** Undefined when the server has no database or no secret: everyone is then a guest. */
export const auth =
  db && BETTER_AUTH_SECRET
    ? betterAuth({
        database: drizzleAdapter(db, { provider: "pg", schema }),
        emailAndPassword: { enabled: true },
        socialProviders: google && { google },
        // In memory, each server instance would count on its own.
        rateLimit: { storage: "database" },
      })
    : undefined;

/** The ways to sign in that this server offers. */
export const signInMethods = { password: Boolean(auth), google: Boolean(auth && google) };

export type SignInMethods = typeof signInMethods;

/** The id of the signed-in user, or undefined for a guest. */
export async function readUserId({ headers }: Request): Promise<string | undefined> {
  // Guests are the most common: no need to ask the database.
  if (!auth || !(headers.has("cookie") || headers.has("authorization"))) return undefined;
  return (await auth.api.getSession({ headers }))?.user.id;
}
