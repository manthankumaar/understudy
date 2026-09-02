# Enable Google OAuth (Understudy)

App code is already wired (`signInWithGoogle` → `/auth/callback`).
You only need Google Cloud + Supabase dashboard config.

## Your project values

| Setting | Value |
|---|---|
| Supabase project URL | `https://jwyqnoosphrnafmdkpyj.supabase.co` |
| **Google redirect URI** (paste into Google Cloud) | `https://jwyqnoosphrnafmdkpyj.supabase.co/auth/v1/callback` |
| App callback | `http://localhost:3000/auth/callback` |
| Site URL | `http://localhost:3000` |

## 1) Google Cloud Console

1. Open [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials)
2. Create project (or pick one) → **Create credentials** → **OAuth client ID**
3. If asked, configure OAuth consent screen:
   - User type: **External**
   - App name: `Understudy`
   - Add your email as test user
4. Application type: **Web application**
5. Name: `Understudy local`
6. **Authorized JavaScript origins**
   - `http://localhost:3000`
7. **Authorized redirect URIs**
   - `https://jwyqnoosphrnafmdkpyj.supabase.co/auth/v1/callback`
8. Create → copy **Client ID** and **Client Secret**

## 2) Supabase Dashboard

1. Open [Google provider settings](https://supabase.com/dashboard/project/jwyqnoosphrnafmdkpyj/auth/providers?provider=Google)
2. Enable **Google**
3. Paste Client ID + Client Secret
4. Save

## 3) Supabase URL config

Open [URL Configuration](https://supabase.com/dashboard/project/jwyqnoosphrnafmdkpyj/auth/url-configuration)

**Site URL**
```
http://localhost:3000
```

**Redirect URLs** (add all)
```
http://localhost:3000/auth/callback
http://localhost:3000/auth/confirm
http://localhost:3000/**
```

## 4) Test

1. Restart `npm run dev` if needed
2. Go to `/sign-in`
3. Click **Continue with Google**
4. You should land on `/dashboard` after consent

## Common failures

| Error | Fix |
|---|---|
| `redirect_uri_mismatch` | Google redirect must be exactly the Supabase `/auth/v1/callback` URL above |
| `provider is not enabled` | Google toggle still off in Supabase Providers |
| Stuck on callback | Add `http://localhost:3000/auth/callback` to Redirect URLs |
| `Access blocked: app not verified` | Add your Google account under OAuth consent **Test users** |
