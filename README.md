# meinardga.dev

Source for my portfolio at [meinardga.dev](https://meinardga.dev). I'm Meinard Ga, a full-stack developer (React and Next.js in front, NestJS and Postgres behind), available full-time from April 2027.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4
- React Three Fiber and drei for the 3D Stack
- MDX for the case studies (`content/work/*.mdx`)
- Vitest and Testing Library for unit tests, Playwright for end-to-end tests
- Hosted on Vercel with Vercel Web Analytics (no cookies)

## How it fits together

- **Hero (`components/hero/`).** Server-rendered type and a portrait. It never waits for WebGL.
- **Stack section (`components/sections/Stack.tsx`, `components/stack/`).** A device taken apart: display (interface), logic board (API) and hard drive (data), each next to one result. A static image renders first. The 3D canvas loads when the section is close and replaces the still only when the device can handle it. It falls back to the still on reduced motion, no WebGL, low device memory, a low measured frame rate, a lost WebGL context, or a render error. The canvas pauses when it's off-screen or the tab is hidden.
- **Stack logic (`components/stack/`).** Motion, capability checks, model parts and materials are plain TypeScript modules, kept apart from the React Three Fiber components. Mesh names in the `.glb` files end in their material (`api_gold`).
- **Projects (`content/projects.ts`).** One list drives the Work and More projects sections, the case-study routes (`/work/[slug]`) and the sitemap. Case studies carry a screenshot; the smaller projects are text only.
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
| `uv run scripts/blender/board_texture.py` | Redraw the printed logic board (shares `stack_layout.py` with the model) |

Set `NEXT_PUBLIC_SITE_URL` to override the canonical URL (defaults to `https://meinardga.dev`).
