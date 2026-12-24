import { auth } from "../../../../src/server/auth";

const handle = (request: Request) =>
  auth?.handler(request) ??
  Response.json({ error: "Accounts are not set up on this server" }, { status: 404 });

export { handle as GET, handle as POST };
