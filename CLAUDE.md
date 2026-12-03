# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build` (typecheck + production build)
- `npm run lint` — ESLint, `--max-warnings 0` (CI enforced)
- `npm run format` / `npm run format:check` — Prettier on `src/**/*.{js,jsx,ts,tsx}` (CI enforced; includes tailwind class sorting plugin)
- `npm run deploy` — `gh-pages -d dist`
- No test suite exists.

## Architecture

Client-only React 18 + Vite + TypeScript + Tailwind + shadcn/Radix UI app for building icons in the browser. `@` aliases `src/` (vite.config.ts, tsconfig).

- **State**: single zustand store, `src/store/useStore.ts`. Holds `svgSettings` (all visual params; defaults in `defaultSvgSettings`), `selectedSvgName` (lucide icon name), and `customSvg` (uploaded SVG as a data URL). `updateSvgSetting(key, value)` takes an untyped string key.
- **Rendering**: `src/App.tsx` renders the preview inside `#svg-container` (256x256) from store state, applying settings as inline styles. Icons come from `lucide-react` via `svgs[selectedSvgName]`; if `customSvg` is set, it is decoded from base64 and injected with `dangerouslySetInnerHTML` instead, scaled using its `viewBox`.
- **Export**: `src/lib/image.ts` uses `html-to-image` on the `#svg-container` DOM element (PNG/JPG download, clipboard copy). Keep that element ID stable.
- **Shareable URLs**: settings are loaded on mount from the `?s=` query param (base64-encoded JSON of `SvgSettings`).
- **UI**: `src/components/editing-section.tsx` holds the controls; `icons-dialog.tsx` is the icon picker; `components/ui/` is shadcn-generated (see `components.json`).
- **Build**: `vite.config.ts` splits each `node_modules` package into its own chunk and runs compression and imagemin plugins.
