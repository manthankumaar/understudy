# Understudy Chrome extension

Manifest V3 teaching extension: record a portal lookup once, tag values, keep steps in plain language.

## Load in Chrome

```bash
# from repo root
npm install
npm run dev:extension
```

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select `extension/dist`
4. Open a portal tab (e.g. `http://localhost:3000/demo/supplier`)
5. Click the Understudy icon → **Start teaching**

Watch mode rebuilds `dist/` on save. Click **Reload** on the extension card after each rebuild.

## What’s in this shell

| Surface | Role |
|---|---|
| Popup | “Teach me what you check” / start + stop |
| Background SW | Recording session state (`chrome.storage.session`) |
| Content script | Floating recording bar, hover outline, click/value capture |

Session state lives in `chrome.storage.session` during teaching. **Save check** converts the session into a Flow, `POST`s it to the Express API (`API_ORIGIN` from `extension/.env`, default `http://localhost:4000/flows`), and opens `/flows/{id}/verify` for replay-before-save.

Sign in to Understudy in Chrome first, and teach on the web app origin (`WEB_APP_ORIGIN` in `extension/.env`) so the content script can call the API with credentials.

## Env

```bash
cp .env.example .env
```

| Variable | Default | Used for |
|---|---|---|
| `WEB_APP_ORIGIN` | `http://localhost:3000` | Open verify/dashboard tabs |
| `API_ORIGIN` | `http://localhost:4000` | Authenticated `POST /flows` |

## Production env

On a deployed stack (`https://app.YOURDOMAIN` + `https://api.YOURDOMAIN`), rebuild the extension so teaching saves to the live API:

```bash
WEB_APP_ORIGIN=https://app.YOURDOMAIN
API_ORIGIN=https://api.YOURDOMAIN
```

Then `npm run build -w @understudy/extension` and load `extension/dist`. Sign in on the web app first so the API session cookie exists.

## Scripts

- `npm run dev -w @understudy/extension` — watch build
- `npm run build -w @understudy/extension` — typecheck + production build
- `npm run typecheck -w @understudy/extension`
