# Credential exposure & rotation runbook

**Status:** OPEN — awaiting owner-side key rotation
**Audit date:** 2026-12-08
**Scope:** full git history + working tree scan for hardcoded secrets,
client-side env leaks, and secret-handling paths.

## Exposed credentials (public repo history)

The GitHub repo `Munyah17/TopMeApp` is **public**. Two real credentials were
committed to history and remain recoverable by anyone who clones it:

### 1. Supabase service-role JWT — CRITICAL

- **Where:** `scripts/cleanup-insurance-services.ts`
- **Introduced:** `c3b9e5c` · **Removed from tip:** `2eda76f`
- **What it is:** legacy `service_role` JWT for project `tmqwqmtbcsjdtyksiatw`.
  Full Postgres access, bypasses every RLS policy. Valid until ~2035 —
  it does **not** expire on its own.
- **Rotation steps (owner):**
  1. Supabase Dashboard → Project Settings → API → **rotate JWT secret**
  2. Copy the new anon + service-role keys into Vercel env vars
     (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and local
     `.env.local`
  3. Redeploy on Vercel
  4. Accept the side effect: all existing sessions die with the old secret —
     users sign in again once
- **Verification:** Supabase Logs → check for `service_role` REST calls from
  unfamiliar IPs before and after rotation. GitHub secret-scanning may have
  already notified Supabase.

### 2. TariqifyIMS live key pair — HIGH

- **Where:** `.env.example`
- **Introduced:** `e201c3e` · **Removed from tip:** `df09929` (commit message
  already flags "MUST be rotated with Tariqify before launch")
- **What it is:** `tqfy_sk_live_…` (secret) + `tqfy_pk_live_…` (publishable)
  for the Motions insurance underwriter API.
- **Rotation steps (owner):** request a fresh key pair from TariqifyIMS, then
  update `TARIQIFY_API_KEY` / `TARIQIFY_PUBLISHABLE_KEY` in Vercel + `.env.local`.

### Optional cleanup

History scrubbing (`git filter-repo`/BFG) removes the strings from history but
does NOT revoke the keys — rotation is the fix. Scrub only if you want the
noise gone; it rewrites all commit SHAs and everyone must re-clone.

## Verified clean (2026-12-08 audit)

- Working tree: zero hardcoded secrets; all access via `process.env`
- `.env*` gitignored with `!.env.example` exception; example = placeholders only
- No client component imports `server.ts` / `env.ts` / `crypto` — browser
  bundle gets types + server action stubs only
- `createAdminClient` (service-role) used only in route handlers, server
  actions, and server pages; `env.ts` carries `import "server-only"`
- `api_modules.key_encrypted`: AES-256-GCM at rest via `API_ENCRYPTION_KEY`,
  decrypted server-side only; decrypt errors log the message, never the key
- `.env.example` history: SMTP, Paynow, TXTZW, Stripe, BillPay, CRON_SECRET,
  API_ENCRYPTION_KEY were placeholders in every revision
- `NEXT_PUBLIC_*` vars are public-safe by design (URL, anon key, app name,
  VAPID public key)
- No `.pem`/`.key`/backup/dump files tracked; `release.js` reads `.env.local`
  without logging values

## Recurring check

Before any launch-window push: `git log -p` new commits for `eyJ`, `sk_live`,
`tqfy_`, `whsec_`, `password=`, and `.env` diffs. GitHub secret scanning +
the `vibecoding-protocol` rules are the standing guardrails.
