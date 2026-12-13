# Ask Spuddy

Ask Spuddy, a smug potato, anything, and get back confident, hilarious nonsense. Each Question stands alone: Spuddy remembers nothing. See [GLOSSARY.md](GLOSSARY.md) for the words we use.

## How it fits together

- **The page** (`src/`) is a Vite + React app, built mobile-first. Spuddy is an SVG (`src/Spuddy.tsx`) that blinks, wobbles while thinking and flaps its mouth while talking.
- **The function** (`api/ask.ts`) is a Vercel Function. It takes `POST /api/ask` with `{ "question": "..." }` and streams Spuddy's Answer back as server-sent events. The logic lives in `server/`:
  - `server/answer.ts` holds Spuddy's instructions and the call to Claude: Opus 5.5 at low effort, with server-side refusal fallbacks switched on.
  - `server/handler.ts` checks the Question (200 characters at most) and turns the Answer into the event stream.
- **When there's no Answer**, Spuddy says something in character instead:
  - Vercel's firewall blocks someone for asking too often (HTTP 429).
  - Claude declines the Question.
  - Anything else breaks.
- **Nothing is stored.** The function never logs Questions; errors are logged by type only.

## Run it locally

1. Get an API key from the [Claude Console](https://platform.claude.com). A Claude subscription doesn't cover API usage.
2. Put the key in `.env.local`, which git ignores:
   ```sh
   echo 'ANTHROPIC_API_KEY=sk-ant-...' > .env.local
   ```
3. Install and start:
   ```sh
   npm install
   npm run dev
   ```

`npm run dev` also serves `/api/ask`, because a small plugin in `vite.config.ts` runs the same function inside the dev server. You don't need the Vercel CLI to run it locally. Without a key, you'll only ever get the "brain has gone to mash" line.

| Script | What it does |
| --- | --- |
| `npm run dev` | Page and function, with hot reload |
| `npm test` | Tests for the function (Vitest) |
| `npm run lint` | Oxlint |
| `npm run build` | Type-checks everything, then builds the page into `dist/` |

## Deploy to Vercel (one-off setup)

1. **Import the repo.** On vercel.com choose **Add New → Project** and import `ask-spuddy`. Vercel detects Vite; keep the defaults. After that, every push to `main` deploys, and every pull request gets a preview link.
2. **Add the key.** Under **Settings → Environment Variables**, add `ANTHROPIC_API_KEY` for Production and Preview, then redeploy.
3. **Limit Questions to 20 an hour per person.** Under **Firewall**, add a rate-limit rule:
   - Request path equals `/api/ask`
   - Fixed window of 3600 seconds, 20 requests, keyed by IP
   - Action: rate limit

   The Hobby plan allows one such rule. Or, with the Vercel CLI:
   ```sh
   vercel firewall rules add "Spuddy rate limit" \
     --condition '{"type":"path","op":"eq","value":"/api/ask"}' \
     --action rate_limit --rate-limit-window 3600 --rate-limit-requests 20 \
     --rate-limit-keys ip --yes
   ```
4. **Cap the spend.** In the Claude Console, set a monthly spend limit of $10, which is roughly 1,200 Answers. Once the cap is reached, Spuddy goes quiet in character and the bill stops there.
