import { oneTimeTokenClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [oneTimeTokenClient()],
  fetchOptions: {
    // Offline, gives an error like any other instead of throwing.
    customFetchImpl: (input, init) =>
      fetch(input, init).catch(() => new Response(null, { status: 503 })),
  },
});
