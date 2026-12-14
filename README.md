# DataFam Mumbai Portal

A mobile-first React and TypeScript community portal for DataFam Mumbai. It follows the community's public "Learn. Share. Grow." identity and the Extended Portal PRD.

## What is here

- React Router pages: `/`, `/arena`, `/leaderboard`, `/datasets`, and `/certificate`.
- Responsive dark interface, perspective particle globe, animated details, and reduced-motion support.
- Daily Gemini insight endpoint with date-based browser caching and a local quote fallback.
- Formspree AJAX submissions when configured; otherwise submissions are clearly saved as private, manageable local drafts.
- A searchable, sortable, refreshable community leaderboard and a dataset shelf with region filters, saved items, and `Ctrl/⌘ K` search.
- Profile-verified, high-resolution A4 landscape PDF certificates, plus reduced-motion and mobile navigation support.
- Vercel-ready SPA routing and a server-side Gemini function.

The official DataFam Mumbai LinkedIn cover is bundled locally at `public/assets/datafam-linkedin-cover.jpg`. The DataFam chart mark is a local vector used in the interface and PDF template.

## Run locally

```sh
npm install
npm run dev
```

For a production build:

```sh
npm run build
```

## Configure integrations

Copy `.env.example` to `.env.local` for public Vite settings and local configuration:

| Variable | Required for | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | Generated daily insight | Server-only secret. Set in Vercel Project Settings → Environment Variables for production. Never rename it to `VITE_GEMINI_API_KEY`; client-prefixed values are public. |
| `GEMINI_MODEL` | Optional model selection | Defaults to `gemini-2.5-flash`. |
| `VITE_LEADERBOARD_ENDPOINT` | Optional override for leaderboard and certificate verification | Defaults to the DataFam Mumbai Google Apps Script endpoint. A replacement should return an array (or `{ "data": [...] }`) with `name`, `totalPoints`, `linkedinUrl`, and optional `tier`. Snake-case `full_name`, `total_points`, and `linkedin_url` are also accepted. |
| `VITE_FORMSPREE_ENDPOINT` | Project submissions | Formspree AJAX endpoint, e.g. `https://formspree.io/f/your-form-id`. |

The configured community endpoint currently responds with an empty JSON array, so the leaderboard displays its “Awaiting challengers” state until contributors are returned. The daily insight falls back to local copy when Gemini is not configured or unavailable.

### Keeping API keys secure

Do not put real API keys in `.env.example`, source files, commits, or chat. For the live Gemini API, add `GEMINI_API_KEY` as a server-side environment variable in **Vercel → Project Settings → Environment Variables**, then redeploy. A GitHub Actions repository secret is separate: it is only available to GitHub Actions workflows and does not automatically configure Vercel. There is currently no workflow that consumes a GitHub secret.

For local development, `npm run dev` starts Vite only; Vite does not run the Vercel `/api/daily-insight` function. It will use the built-in fallback insight. To test the API function locally, use the Vercel CLI (`vercel dev`) with `GEMINI_API_KEY` set in Vercel's local environment.

## Deploy to Vercel

Import the repository as a Vite project with the repository root as the project root. Vercel detects the `npm run build` command and `dist` output. Add any configured integration variables in **Project Settings → Environment Variables**, redeploy, and verify all five routes. The Gemini key is used only by `/api/daily-insight`; the leaderboard URL and Formspree endpoint are public client configuration.

## Public references

- [DataFam Mumbai LinkedIn page](https://www.linkedin.com/company/datafam-mumbai/)
- [DataFam Mumbai LinkedIn group](https://www.linkedin.com/groups/10143716/)
- [DataFam Mumbai website](https://www.datafammumbai.site/)
