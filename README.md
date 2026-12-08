# meinardga.dev

Source for my portfolio at [meinardga.dev](https://meinardga.dev). I'm Meinard Ga, a full-stack developer (React and Next.js in front, NestJS and Postgres behind), available full-time from April 2027.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4
- React Three Fiber and drei for the 3D hero
- MDX for the case studies (`content/work/*.mdx`)
- Vitest and Testing Library for unit tests, Playwright for end-to-end tests
- Hosted on Vercel with Vercel Web Analytics (no cookies)

## How it fits together

- **Hero (`components/hero/`).** The page renders a static image of "the Stack" first, so content never waits for WebGL. The 3D canvas is loaded lazily and replaces the still only when the device can handle it. It falls back to the still on reduced motion, no WebGL, low device memory, a low measured frame rate, a lost WebGL context, or a render error. The canvas pauses when it's off-screen or the tab is hidden.
- **Stack logic (`components/stack/`).** Geometry, motion curves, capability checks and model parts are plain TypeScript modules with their own tests, kept apart from the React Three Fiber components.
- **Projects (`content/projects.ts`).** One list drives the Work section, the case-study routes (`/work/[slug]`) and the sitemap. Case studies carry a screenshot; compact "other work" cards are text only.
- **Security.** Content Security Policy and other headers live in `next.config.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm check` | Typecheck, lint and unit tests |
| `pnpm build` | Production build |
| `pnpm test:e2e` | Playwright end-to-end tests |
| `pnpm images` | Recapture the Stack stills and project screenshots |
| `pnpm blender:build` | Rebuild the Stack `.glb` models with headless Blender (`scripts/blender/build_stack.py`) |

Set `NEXT_PUBLIC_SITE_URL` to override the canonical URL (defaults to `https://meinardga.dev`).
