# BlaBlaScreen

Open-source accessibility platform for deaf and hard-of-hearing people. It captions live speech,
summarizes it, and turns a few keywords into sentences spoken aloud. French first, Malagasy second.

## Architecture

pnpm monorepo, TypeScript strict everywhere.

| Workspace          | Role                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `packages/ai-core` | AI provider clients with key rotation, prompts, Malagasy text normalizer, audio chunking, speech, transcripts and exports |
| `packages/ui`      | Design tokens, line icons and React components shared by both apps                                                        |
| `apps/web`         | Next.js app (App Router, Tailwind CSS) and the API routes that hold the provider keys                                     |
| `apps/extension`   | Chrome extension (Manifest V3, Vite, React) with a side panel that captions a tab                                         |

Both packages are consumed as TypeScript source, so they have no build step: each app bundles them.

The server's API keys never leave it. Both apps call the web app's API routes, never an AI provider.

## Free stack

No paid API is used.

| Need                              | French                        | Malagasy                                                     |
| --------------------------------- | ----------------------------- | ------------------------------------------------------------ |
| Speech to text                    | Groq `whisper-large-v3-turbo` | Gemini `gemini-3.5-flash-lite`                               |
| Live summary and keywords         | Groq `openai/gpt-oss-120b`    | Groq `openai/gpt-oss-120b`                                   |
| Keywords to sentences             | Groq `openai/gpt-oss-20b`     | Gemini `gemini-3.5-flash-lite`                               |
| Fallback for summaries, sentences | Gemini                        | Gemini for summaries, Groq for sentences                     |
| Text to speech, in the browser    | `window.speechSynthesis`      | `darioooooo0o/malagasy-tts-mgvoca` (ONNX, `onnxruntime-web`) |

Free tiers are small and change often. In December 2026 Groq allows 100 requests a day per model
for each organization: see its [rate limits](https://console.groq.com/docs/rate-limits).

## Web app

| Page        | Role                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------- |
| `/`         | Live conversation and summary, keywords turned into speech, and a drawer of quick phrases |
| `/sessions` | Saved sessions: search, filter, read again, copy, export to `.md`                         |
| `/settings` | Account, text size, speech rate, Malagasy voice, the user's own API keys, privacy notice  |

The microphone is muted while the app speaks, so that it never captions its own voice.

French captions come at once from the browser's speech recognition. On a computer, each 25 seconds
of speech also goes to Groq, whose text replaces the live one. Phones cannot do both at the same
time, so they keep the browser's text. In a browser without speech recognition, all the French text
comes from Groq, every 25 seconds. Malagasy goes to Gemini in overlapping 4-second chunks.
Silent chunks are never sent.

Settings are kept in the browser, and so are the user's own keys: they go with each request to the
API routes, which use them in place of the server's and do not store them.

## Offline

After one visit, the web app opens without a network: `apps/web/public/sw.js` keeps the three pages
and their files. Pages come from the network first, and build files from the cache first. Sessions and
phrases are in IndexedDB, French is spoken by a voice of the device if it has one, and Malagasy once
its voice is downloaded in `/settings`. Captions of Malagasy, summaries and rephrasing need the network,
and so do French captions in browsers that recognize speech on a server, as Chrome usually does.

The service worker only runs in production: try it with `pnpm build` and then
`pnpm --filter @blablascreen/web start`. The answers of `/api` are never cached, except the one that
tells who is signed in.

## Accounts

On `/`, a welcome screen lets new visitors sign in, create an account or go on without one. The browser
remembers the choice to go on without one. A server without accounts does not show this screen.

Guests can use captions, summaries, rephrasing, speech and the built-in quick phrases. Saving sessions
and adding phrases need an account, except on a server without accounts, where both stay in the
browser. What a guest saved with an earlier version shows again, and goes to the account, after
signing in.

Accounts need a [Neon](https://neon.tech) PostgreSQL database, read by [Better
Auth](https://better-auth.com) through Drizzle. They stay off until `DATABASE_URL` and
`BETTER_AUTH_SECRET` are set.

```sh
# After filling in the account variables in apps/web/.env.local:
pnpm db:migrate                                  # creates or updates the tables
pnpm --filter @blablascreen/web db:generate      # writes a migration after a change to schema.ts
```

Users sign in with an e-mail and a password, or with Google once `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set. No e-mail is ever sent, so a forgotten password cannot be reset.

For signed-in users, `/api/user/sessions` and `/api/user/phrases` keep a copy of what IndexedDB holds.
The app always reads IndexedDB, and syncs when it opens, after each change and when the network comes
back. The latest change to an item wins, and a deletion always does. Signing out erases from the
browser what the account has. "Supprimer mon compte et mes données cloud" in the settings erases the
user and all their data from the database, through `DELETE /api/user/account`.

A session lasts 30 days after its last use, and is renewed at most once a day. Offline, signed-in users
keep their sessions and phrases.

To link the extension, "Relier l'extension" in the web app's settings gives a code to paste in the
extension's settings. It uses the web app's session, so it lasts as long, and
signing out there unlinks it.

## Extension

The side panel captions the sound of one tab, in two modes. It never listens to the microphone, so
the user's own words are not in the transcript.

| Mode    | Role                                                                                        |
| ------- | ------------------------------------------------------------------------------------------- |
| Réunion | Live transcript with pinned passages, AI summary, export to `.md`                           |
| Vidéo   | Subtitles over the video, even in full screen, with size, style and position; `.srt`, `.md` |

An offscreen document records the tab and plays its sound back, so captions go on when the panel is
closed. Each chunk of 8 seconds in French, or 4 in Malagasy, goes to the web app's API, unless it is
silent. With Groq's 100 free requests a day, that is about 13 minutes of French for each organization,
whose keys all share that quota: users can add their own key for longer sessions. Sessions stay in
`chrome.storage.local`, and finished ones are also copied to the user's account once the extension is
linked to it.

Subtitles in `.srt` are timed from the start of the capture, not from the start of the video.

The app's own API routes accept any Chrome or Edge extension, and refuse other websites.

## Deployment

Set the variables of `.env.example` on the host. For accounts, `BETTER_AUTH_URL` must be the public
address of the web app, and the tables must exist: run `pnpm db:migrate` against that database.
Google also needs `<BETTER_AUTH_URL>/api/auth/callback/google` as an authorized redirect URI.

Each AI route accepts a number of requests an hour, by user or by IP address: see
`apps/web/src/server/rate-limit.ts`. Signed-in users and those who bring their own key get more.
Syncing and linking the extension are limited too. The count is kept in the database, or in the memory
of each server instance without one. The address is the last one in `X-Forwarded-For`, so run the app
behind a proxy that sets it, as Vercel does.

People behind one shared address, as on many mobile networks, share the guests' limit.

## Getting started

Requires Node.js 22 or later and pnpm 9.

```sh
pnpm install
cp .env.example apps/web/.env.local   # then fill in the keys
pnpm dev:web   # http://localhost:3000, health check at /api/health
pnpm dev:ext   # rebuilds apps/extension/dist on each change
pnpm dev       # both
```

To load the extension, in Chrome or Edge 116 or later, run
`pnpm --filter @blablascreen/extension build` (not needed while `pnpm dev:ext` runs), open
`chrome://extensions` (or `edge://extensions`), turn on developer mode and load
`apps/extension/dist` unpacked. Then open the tab to caption and click the BlaBlaScreen icon in the
toolbar: Chrome only lets an extension capture a tab where its icon was clicked. The server address
is in the panel's settings, `http://localhost:3000` by default.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## License

MIT, see [LICENSE](LICENSE). The Malagasy text normalizer is adapted from
[Babakoto](https://github.com/colombefioren/BABAKOTO), and the code that prepares text for the Malagasy
voice from [mg-voca](https://huggingface.co/darioooooo0o/malagasy-tts-mgvoca), both under Apache-2.0.
See [NOTICE](NOTICE), also for the voice and the fonts.
