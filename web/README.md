# HadCtrl web

The website for HadCtrl: a landing page and the signed-in web app. It uses the **same Supabase backend, accounts, RLS and RPCs** as the iPhone app.

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion 12, `@supabase/ssr` cookie sessions.
- Arabic-first RTL with an in-app English switch (cookie `hc_lang`), light/dark/system theme (cookie `hc_theme`).
- Fonts are self-hosted (`@fontsource/ibm-plex-sans-arabic`, `@fontsource/ibm-plex-sans`). Janna LT is not used (license not confirmed, see Brand/README.md).

## Environment

Only **public** values (the same ones the iOS app ships):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Never add a `service_role`/secret key, database password, or any Apple/APNs key to this project or to Vercel.

## Commands

```
npm ci
npm run typecheck
npm test          # parity tests with the iOS domain rules (node --test)
npm run build
npm start
```

## Security model

- `src/proxy.ts` refreshes the session cookie and keeps `/app` behind sign-in. It is a navigation guard only.
- Every read is an RLS-scoped select; every write is an RPC (`transition_task`, `decide_report`, `decide_measurement`, `decide_goal`, `decide_achievement`, `create_task`, `mark_notification_read`, `prepare_signature`/`finalize_signature`, …) that checks identity, membership, expected version and `request_id` on the server.
- Buttons follow the same permission rules as the app (`src/lib/domain.ts`), but hiding a button is never the access control.
- Strict security headers and a CSP that allows only this origin and the Supabase project (`next.config.ts`).
