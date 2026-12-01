---
description: "Comprehensive Production Protocol — security, architecture, and quality rules for all work on TopMe"
trigger: always_on
---

# Vibecoding Rules — Comprehensive Production Protocol

These rules govern ALL code written for this project. Where the generic
protocol assumes a different stack, the **TopMe stack notes** at the bottom
describe the deliberate adaptation — follow those, not the literal wording.

## 1. STRICT ARCHITECTURE: BACKEND-ONLY DATA ACCESS

The Golden Rule: Frontend → Backend / Edge → Database. Never allow
Frontend → Database.

- NEVER write business logic in Client Components.
- NEVER use client-side SDK methods (`.select`, `.insert`, `.update`,
  `.delete`, `.rpc`) directly in the frontend for writes or privileged reads.
- ALWAYS use Next.js Server Actions, API Routes, or Edge Functions for ALL
  data access that is not covered by the stack-note exceptions below.

## 2. DATABASE SECURITY & ACCESS (RLS)

- Enable Row Level Security (RLS) on ALL tables.
- RLS policies must be restrictive and reviewed before any table ships.
- The `service_role` key is root access. NEVER expose it to any client —
  server-side only (Server Actions, Route Handlers, server-only modules).
- Authorization (least privilege): extract userId strictly from the auth
  token/session. If the token is invalid or missing → 403 immediately.
  After authentication, authorize and return ONLY data the user may see.
- RPC lockdown: for every `CREATE FUNCTION`, run
  `REVOKE EXECUTE ON FUNCTION <name> FROM public;` and
  `REVOKE EXECUTE ON FUNCTION <name> FROM anon;`, then grant EXECUTE only
  to the roles that need it (`authenticated`/`service_role`).

## 3. APPLICATION SECURITY PROTOCOLS

- Storage: no public buckets for new uploads; rename files to
  `crypto.randomUUID()` before upload; retrieve via `createSignedUrl`, never
  expose direct paths.
- Payments & webhooks: NEVER trust `req.body` directly. ALWAYS verify the
  provider signature (Stripe `constructEvent`, Paynow hash check, VitalPay /
  BillPay / Tariqify webhook secrets). If verification fails → 400.
- Input validation & rate limiting: NEVER trust user input. Validate every
  API input field with Zod (or equivalent); on failure return HTTP 400
  before any DB logic. Rate-limit all mutation endpoints, especially auth
  and payment routes (`check_rate_limit` RPC exists for this).
- Environment variables: NEVER hardcode secrets — always `process.env.*`.
  Validate env vars (Zod) at build/startup where practical. Secrets live in
  `.env.local` / Vercel env only — never in `.env.example`, docs, scripts,
  or committed files.

## 4. ERROR HANDLING & LOGGING

- Error obfuscation: NEVER return raw error messages or stack traces to the
  client in production — generic "Internal Server Error" only.
- Try/catch mandate: ALWAYS wrap API routes / server actions in try/catch;
  log the real error internally only.
- Privacy in logs: NEVER log whole objects (`user`, `req`, `res`). Log only
  specific IDs and status messages. Strip PII (email, phone, IP) before
  logging.

## 5. CHANGE MANAGEMENT & AUTOMATION

- Downstream analysis: before ANY change, analyze effects on data
  relationships, auth flows, authorization rules, user permissions, and
  cross-feature interactions.
- Verification: confirm with the user before structural changes,
  large-scale refactors, or security-sensitive modifications.
- Prefer CLI execution (git, Supabase, Vercel) over manual steps.
- DESTRUCTIVE OPERATIONS (ABSOLUTE): NEVER run scripts that delete
  databases, drop production tables, or reset data for active users. No
  exceptions — escalate to the owner instead.

## 6. TESTING & QUALITY ASSURANCE

- Definition of Done: a feature is NOT done until it works locally, the
  happy path is verified, and no existing tests are broken.
- Bug fixes MUST include a reproduction step. Changes to payments, auth, or
  data deletion MUST be verified with extreme caution.
- "Break the Build" policy: run `tsc --noEmit` and `eslint` before every
  commit; verify the production build compiles before pushing. NEVER push
  code that fails strict checks — treat type errors as runtime errors.

## 7. PRE-CODE CHECKLIST

Before generating code, verify:

- [ ] Architecture: does this ask the frontend to talk to the DB directly?
      (If YES → redesign through a server action / route handler)
- [ ] Auth/Authz: are authentication checks present? Least privilege held?
- [ ] Data protection: sensitive data encrypted? Input validated? Output
      encoded (XSS)? SQL-injection safe (parameterized queries / ORM)?
- [ ] Config: any hardcoded credentials or secrets? (If YES → reject)
- [ ] Resilience: error handling and timeouts present?

---

## TopMe stack notes (deliberate adaptations)

This app is **Next.js 16 (App Router) + Supabase (Auth + Postgres + RLS) +
Vercel**. The protocol above was written generically; these are the binding
interpretations for this codebase:

- **Supabase SSR pattern is the backend boundary.** Server Components, Server
  Actions (`src/lib/actions/`), and Route Handlers (`src/app/api/`) may use
  the server Supabase client (`@/lib/supabase/server`) and, where the code
  already does, the service-role client — all server-side only.
- **The browser client (`@/lib/supabase/client`) is allowed ONLY for:**
  `supabase.auth.*` calls and RLS-scoped reads/realtime channels carrying the
  user's own JWT (e.g. chat subscriptions). It must NEVER be used for writes
  that bypass RLS intent, and `service_role` must never reach it.
- **RLS with policies, not zero-policy.** This schema relies on RLS policies
  (`supabase/schema.sql`, `supabase/migrations/`). Do NOT strip policies or
  move everything to service-role — instead keep policies tight and prefer
  server actions for anything sensitive. New tables: enable RLS + write
  explicit restrictive policies + follow the RPC lockdown rule.
- **Webhooks already in play:** Paynow (`/api/wallet/topup/paynow/callback`
  hash verification), Stripe (`constructEvent`), VitalPay, BillPay, and
  TariqifyIMS webhook secrets — extend the same verify-or-400 pattern to any
  new provider.
- **Rate limiting** is implemented via the `check_rate_limit` Postgres RPC —
  reuse it for new mutation endpoints.
- **Storage:** all current buckets (`product-images`, `payment-banners`,
  `chat-images`, `chat-voice`) are public by design — filenames are
  `crypto.randomUUID()`-randomized and contents are non-sensitive, so
  `getPublicUrl` is acceptable for them. `createSignedUrl` is REQUIRED for
  any future private bucket (KYC docs, payment proofs). New buckets must
  have `file_size_limit` + `allowed_mime_types` set.
- **Commits:** per AGENTS.md, commit and push to `origin/main` after
  completing work — Vercel deploys `topme.co.zw` automatically.
