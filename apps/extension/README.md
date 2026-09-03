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
3. **Load unpacked** → select `apps/extension/dist`
4. Open a portal tab (e.g. `http://localhost:3000/demo/supplier`)
5. Click the Understudy icon → **Start teaching**

Watch mode rebuilds `dist/` on save. Click **Reload** on the extension card after each rebuild.

## What’s in this shell

| Surface | Role |
|---|---|
| Popup | “Teach me what you check” / start + stop |
| Background SW | Recording session state (`chrome.storage.session`) |
| Content script | Floating recording bar, hover outline, click/value capture |

Session state is demo-local during teaching. **Save check** converts the session into a Flow, writes it into the web app `localStorage` (`understudy.flows`), and opens `/flows/{id}/verify` for replay-before-save.

Teach on `http://localhost:3000/...` so the extension can write into the same origin the web app reads.

## Scripts

- `npm run dev -w @understudy/extension` — watch build
- `npm run build -w @understudy/extension` — typecheck + production build
- `npm run typecheck -w @understudy/extension`
