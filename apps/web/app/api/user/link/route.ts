import { isAPIError } from "better-auth/api";
import { auth } from "../../../../src/server/auth";
import {
  failure,
  isBadInput,
  readJson,
  readText,
  respond,
  tooMany,
} from "../../../../src/server/http";
import { limit, readIp } from "../../../../src/server/rate-limit";

export { preflight as OPTIONS } from "../../../../src/server/http";

/** JSON: the `code` shown by the web app. Answers with the token the extension signs in with. */
export function POST(request: Request) {
  return respond(request, async () => {
    if (!auth) return failure(404, "Accounts are not set up on this server");
    const wait = await limit("sync", `ip:${readIp(request)}`, false);
    if (wait) return tooMany(wait);
    try {
      const code = readText((await readJson(request)).code, "code").trim();
      const { headers, response } = await auth.api.verifyOneTimeToken({
        body: { token: code },
        returnHeaders: true,
      });
      return Response.json({ token: headers.get("set-auth-token"), email: response.user.email });
    } catch (error) {
      if (isBadInput(error)) return failure(400, error.message);
      if (isAPIError(error)) return failure(400, "This code is wrong or too old");
      console.error("Link failed:", error instanceof Error ? error.name : "unknown error");
      return failure(500, "The account could not be linked");
    }
  });
}
