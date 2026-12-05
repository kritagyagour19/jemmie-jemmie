# Jammie Brand Mutation Lab

A mobile-first marketing challenge with three rounds, four brand remixes, and a downloadable 1080 × 1350 ad. React, TypeScript, and Vite.

## Run the lab

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Use Node.js 22.18 or newer. Run `npm test` for the regression checks and `npm run build` for TypeScript checking and the production bundle in `dist/`.

## Referral and analytics

Set `VITE_JAMMIE_REFERRAL_URL` in `.env.local` or the deployment's build settings. Use the exact HTTPS URL for your team, including its query parameters. The build kit's suggested format is `https://jammie.ai/?utm_source=viralhack&utm_campaign=YOUR_TOOL_SLUG`. Restart the dev server or rebuild after changing a Vite setting.

Set `VITE_GA_MEASUREMENT_ID` to a GA4 measurement ID to collect `referral_visit`, `challenge_completed`, `result_made`, `share_clicked`, and `waitlist_clicked` remotely. The app also keeps a small local event log. GA4 only receives event metadata, such as mutation direction and traffic source. Challenge links use a single random `ref` code; the visitor goes straight to round one. An outbound click is measured as an outbound click. Jammie owns confirmation and attribution of completed registrations.

Brand profiles and progress stay in browser storage. The labeled lab templates and Canvas creative run locally; they require no AI or image-service keys.

Design references: [Jammie’s design system](https://design.jammie.ai/) and [the hackathon build kit](https://claude.ai/artifact/BGkCXBVvEQWj3P5FeQtUeA).

## Brand Studio backend

The new studio uses the Gemini API for public-page brand analysis and ad copy. The Vite development server exposes the same endpoints as Vercel Functions. Copy `.env.example` to `.env.local` for local development. For a hosted build, set the keys in Vercel project settings. Keep `GEMINI_API_KEY` and `SUPABASE_SECRET_KEY` server-side.

| Setting | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini website analysis and ad generation |
| `GEMINI_MODEL` | Optional Gemini model override. Default is `gemini-3.5-flash-lite`. |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret for sharing and quota checks |
| `VITE_JAMMIE_REFERRAL_URL` | Team’s tracked Jammie link |
| `VITE_GA_MEASUREMENT_ID` | Optional analytics measurement ID |

Apply the migration in `supabase/migrations/` to the project first. It sets up server-only share data and quotas. Shared snapshots expire after 30 days. The share endpoints store the ad and approved edit. Website analysis stays out of those snapshots.

`GET /api/studio-health` reports whether generation and sharing settings are present. Test Gemini and Supabase with an actual product URL and a team link before launch. Confirm registration attribution separately with Jammie.

The new UI attaches through the default `StudioScreen` export in `src/studio/ui/StudioScreen.tsx`. It receives the live `StudioApi`, the parsed share route, and the referral settings. The original challenge is accessible at `/lab`.
