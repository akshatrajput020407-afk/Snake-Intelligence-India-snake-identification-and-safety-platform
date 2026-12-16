# Snake Intelligence — Local Preview & Deployment Checklist

## 1. Requirements

- Node.js 22.18 or newer (the project declares this requirement).
- npm.
- A Gemini API key for real photo analysis.

## 2. Open a local preview on Windows

1. Extract this ZIP to a normal folder.
2. Open that folder in File Explorer.
3. Click the address bar, type `powershell`, and press Enter.
4. Run `node --version`. Confirm it reports v22.18.0 or newer.
5. Run `npm install`.
6. Copy `.env.example` to `.env.local`.
7. Open `.env.local` in Notepad and set `GEMINI_API_KEY` to your own key.
8. For local development, you may leave `ADMIN_PASSCODE` blank and create the admin passcode through the Research Workspace first-run screen.
9. Run `npm run dev`.
10. Open the local address printed by the terminal (normally `http://localhost:3000`).

Keep `.env.local` private. Never upload it to a public repository or include it in a shared ZIP.

## 3. Production security settings

Before publishing, configure these as private server-side environment secrets:

- `GEMINI_API_KEY`: required for scanner image analysis.
- `ADMIN_PASSCODE`: required to sign in to the Research Workspace in production; production first-run passcode creation is disabled.
- `ADMIN_SESSION_SECRET`: strongly recommended — a long random secret used to sign admin sessions. Set it and keep it stable across restarts and instances.
- `APP_URL`: the deployed app URL, when provided by the host.

The public scanner has a lightweight per-IP limit of 8 analyses per 10-minute window per server process. This is a demo-level guard, not a replacement for a provider-side quota, billing alert, or distributed rate limiter.

## 4. Build checks

- `npm run lint` runs TypeScript checking.
- `npm run build` creates the production frontend bundle.
- `npm start` starts the production server after the build.

A successful local preview does not, by itself, prove the Gemini API key, photo providers, hosting secrets, or emergency contact information are configured correctly. Test those separately before publishing.

## 5. Safety boundary

The image scanner is an experimental visual aid, not a medical diagnosis or a definitive species identification service. Never approach, touch, catch, or handle a snake to obtain a better image. For a suspected bite, seek emergency medical care immediately and follow local emergency guidance; do not delay care to use the app.
