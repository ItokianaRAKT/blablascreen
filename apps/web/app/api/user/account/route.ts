import { eq, inArray, like } from "drizzle-orm";
import { readUserId } from "../../../../src/server/auth";
import { db } from "../../../../src/server/db";
import { failure, respond } from "../../../../src/server/http";
import { session, usage, user, verification } from "../../../../src/server/schema";

/** Erases the signed-in user, with all their data. */
export function DELETE(request: Request) {
  return respond(request, async () => {
    try {
      const userId = await readUserId(request);
      if (!db || !userId) return failure(401, "Sign in first");
      // First what does not refer to the user, so that a failure can be tried again.
      const tokens = db
        .select({ token: session.token })
        .from(session)
        .where(eq(session.userId, userId));
      await db.delete(verification).where(inArray(verification.value, tokens));
      await db.delete(usage).where(like(usage.key, `%:user:${userId}`));
      // Postgres erases the rest with it: sign-ins, passwords, sessions and phrases.
      await db.delete(user).where(eq(user.id, userId));
      return Response.json({});
    } catch (error) {
      // Only the name: the message quotes the query, and so the user's id.
      console.error("Account deletion failed:", error instanceof Error ? error.name : "unknown");
      return failure(500, "The account could not be deleted");
    }
  });
}
