# BlaBlaScreen

Open-source accessibility platform for deaf and hard-of-hearing people. It captions live speech,
summarizes it, and turns a few keywords into sentences spoken aloud. French first, Malagasy second.

## Architecture

pnpm monorepo, TypeScript strict everywhere.

| Workspace          | Role                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| `packages/ai-core` | AI provider clients with key rotation, prompts, Malagasy text normalizer, shared types |
| `apps/web`         | Next.js app (App Router, Tailwind CSS) and the API routes that hold the provider keys  |
| `apps/extension`   | Chrome extension (Manifest V3, Vite, React) with a side panel that will caption a tab  |

`ai-core` is consumed as TypeScript source, so it has no build step: each app bundles it.

API keys stay on the server. The extension must call the web app's API routes, never a provider.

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

| Page        | Role                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------- |
| `/`         | Live conversation and summary, keywords turned into speech, and a sheet of quick phrases |
| `/sessions` | Saved sessions: search, export to `.md` or `.txt`                                        |
| `/settings` | Language, caption size, dark mode, speech rate, the user's own API keys, privacy notice  |

The microphone is muted while the app speaks, so that it never captions its own voice.

Icons are [Papicons](https://github.com/PapillonApp/Papicons), downloaded at build time by
`app/papicons/[name]/route.ts`. To use another one, add its name to `src/lib/papicons.ts`.

French captions come at once from the browser's speech recognition. On a computer, each 25 seconds
of speech also goes to Groq, whose text replaces the live one. Phones cannot do both at the same
time, so they keep the browser's text. Malagasy goes to Gemini in overlapping 4-second chunks.
Silent chunks are never sent. Sessions, phrases and settings stay in the browser.

The API routes have no rate limit or sign-in: add one before a public deployment, or anyone can
spend the server's quota.

## Getting started

Requires Node.js 22 or later and pnpm 9.

```sh
pnpm install
cp .env.example apps/web/.env.local   # then fill in the keys
pnpm --filter @blablascreen/web dev   # http://localhost:3000, health check at /api/health
```

To load the extension, run `pnpm --filter @blablascreen/extension build`, open
`chrome://extensions`, turn on developer mode and load `apps/extension/dist` unpacked.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## License

MIT, see [LICENSE](LICENSE). The Malagasy text normalizer is adapted from
[Babakoto](https://github.com/colombefioren/BABAKOTO) under Apache-2.0, see [NOTICE](NOTICE).
