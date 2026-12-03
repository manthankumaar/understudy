# Enable Google OAuth (Understudy + Express)

Google sign-in is handled by the **Express API**. The web app redirects the browser to the API, Google returns to the API callback, then the API sets the session cookie and sends you back to the Next app.

## Values (local)

| Setting | Value |
|---|---|
| API origin | `http://localhost:4000` |
| Web origin | `http://localhost:3000` |
| **Google redirect URI** | `http://localhost:4000/auth/google/callback` |

## 1) Google Cloud Console

1. Open [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials)
2. Create / pick a project → **Create credentials** → **OAuth client ID**
3. OAuth consent screen (if prompted):
   - User type: **External**
   - App name: `Understudy`
   - Add your Google account as a **Test user**
4. Application type: **Web application**
5. Name: `Understudy local`
6. **Authorized JavaScript origins**
   - `http://localhost:3000`
   - `http://localhost:4000`
7. **Authorized redirect URIs**
   - `http://localhost:4000/auth/google/callback`
   - `https://api.YOURDOMAIN/auth/google/callback` (production)
8. Create → copy **Client ID** and **Client Secret**

Also add production **Authorized JavaScript origins**:

- `https://app.YOURDOMAIN`
- `https://api.YOURDOMAIN`

Keep the localhost origins for local development.

## 2) Backend env

Add to `backend/.env` (see `backend/.env.example`):

```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:4000/auth/google/callback
WEB_ORIGIN=http://localhost:3000
```

Restart the API:

```bash
npm run dev:backend
```

Confirm providers:

```bash
curl -s http://localhost:4000/auth/providers
# → {"google":true}
```

Production (`deploy/.env`):

```bash
WEB_ORIGIN=https://app.YOURDOMAIN
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://api.YOURDOMAIN/auth/google/callback
```

## 3) Test

1. `npm run dev` (frontend) + `npm run dev:backend`
2. Open `/sign-in`
3. **Continue with Google** should be enabled
4. After consent you land on `/dashboard` (or `/onboarding` from sign-up) with an Express session cookie (`understudy.sid` on `:4000`)

## Flow

```
Browser → GET http://localhost:4000/auth/google?next=/dashboard
       → Google consent
       → GET http://localhost:4000/auth/google/callback?code=…&state=…
       → upsert profiles (google_sub) + session
       → redirect http://localhost:3000/dashboard
```

Existing email accounts with the same address are **linked** (Google `sub` stored on the profile). Password stays if it already existed.

## Common failures

| Error | Fix |
|---|---|
| Button stays disabled / `{"google":false}` | Missing `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `backend/.env`; restart API |
| `redirect_uri_mismatch` | Google redirect URI must match **exactly** (local: `http://localhost:4000/auth/google/callback`; production: `https://api.YOURDOMAIN/auth/google/callback`) |
| `Access blocked: app not verified` | Add your account under OAuth consent **Test users** |
| `google_state` on `/sign-in` | Session cookie blocked; ensure you hit the API origin for `/auth/google` (not a rewritten path without cookies) |
| `This account uses Google sign-in` | Profile has no password — use the Google button |
