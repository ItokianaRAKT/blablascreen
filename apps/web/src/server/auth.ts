import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer, oneTimeToken } from "better-auth/plugins";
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
        // 30 days, renewed at most once a day. The linked extension uses the same session.
        session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
        plugins: [
          // The extension has no cookie, so it sends its token itself.
          bearer({ requireSignature: true }),
          // The code that links the extension, valid for 10 minutes.
          oneTimeToken({ expiresIn: 10, storeToken: "hashed" }),
        ],
      })
    : undefined;

/** The ways to sign in that this server offers. */
export const signInMethods = { password: Boolean(auth), google: Boolean(auth && google) };

export type SignInMethods = typeof signInMethods;

/** The id of the signed-in user, or undefined for a guest. */
export async function readUserId({ headers }: Request): Promise<string | undefined> {
  // Guests are the most common: no need to ask the database.
  if (!auth || !(headers.has("cookie") || headers.has("authorization"))) return undefined;
  // Only the auth route can send the browser its renewed cookie: renewing here would let it expire.
  // The extension has no cookie, so its own requests renew the session.
  const query = { disableRefresh: !headers.has("authorization") };
  return (await auth.api.getSession({ headers, query }))?.user.id;
}
