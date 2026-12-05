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
