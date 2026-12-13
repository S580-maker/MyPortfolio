# Stephen Obodai portfolio

A Next.js portfolio recovered from the supplied Claude transcript. It uses a warm editorial visual system, a cursor-swarm construction sequence, and motion that respects the reduced-motion preference.

## Run locally

1. Install Node.js 20.9 or newer.
2. From this folder, run `npm install`.
3. Run `npm run dev`, then open `http://localhost:3000`.
4. Before publishing, run `npm run typecheck`, `npm run lint`, and `npm run build`.

## Personalize

- Replace `Your Name`, the profile description, and contact links in `src/data/site.ts`.
- Add only verified project details in `src/data/projects.ts`.
- Update the journey and skill labels in `src/data/journey.ts` and `src/data/skills.ts`.
- Vercel deployments use `VERCEL_PROJECT_PRODUCTION_URL` (or `VERCEL_URL`) for canonical and social metadata; `site.url` is the local fallback.

The starter data avoids inventing a name, work history, achievements, links, or project results.
