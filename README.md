# tikker.trade Web (Centrafx_www)

React 19 + Vite 6 frontend for tikker.trade, structured to mirror **SFPG-FE** patterns: Redux Toolkit async thunks via Axios, guarded routes, shared components, SCSS design system, and `@` → `src` alias.

## Stack

- Vite 6, React 19, React Router 7
- Redux Toolkit, Axios
- Sass (no inline styles)
- JSX (no TypeScript)

## Getting started

```bash
cp .env.example .env
npm install
npm run dev
```

Dev server defaults to port `5173`. API requests to `/api` proxy to `VITE_API_PROXY_TARGET` (default `http://localhost:8080` for Centrafx_proxy). Use `http://localhost:4100` for direct API access.

## Project layout

- `src/app/constants` — routes, permissions, UI copy (no inlined strings in components)
- `src/utils/api` — `cfxApi` client (credentials, bearer, refresh retry)
- `src/store/features` — domain slices with `createAsyncThunk`
- `src/components` — reusable UI, forms, tables, layout, guards
- `src/pages` — auth, client platform, admin workspace, IB workspace
- `src/assets/styles` — global SCSS + tikker.trade dark theme variables

## Branding

CSS variables are defined in `src/assets/styles/_variables.scss` using the tikker.trade logo palette (`--cfx-primary`, `--cfx-bg`, etc.). Typography uses **Outfit** / **Space Grotesk** from Google Fonts.

## Key flows

- **Auth**: login, invite signup, verify email, forgot/reset password
- **Client**: main dashboard, news (calendar/breaking), analysis, signals, SSE community chat, games, settings, notifications
- **Admin / IB**: workspace list pages, signals desk with live preview template
- **Mobile**: bottom nav ≤700px, sidebar drawer ≤1100px, responsive table cards ≤640px

## Build

```bash
npm run build
npm run preview
```