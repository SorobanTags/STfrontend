# Environment variables and configuration

This is the reference for every environment variable the frontend reads. For setup steps, see the [README](../README.md#setup). For the Stellar and contract settings in depth, see [stellar-integration.md](stellar-integration.md).

## Setup

Copy the template and fill in the values:

```bash
cp .env.example .env.local
```

`.env.local` is git-ignored, so keep real values out of commits.

Next.js reads `.env.local` only at startup, and it inlines every `NEXT_PUBLIC_` variable into the client bundle at build time. After you change a value, restart `npm run dev` or rebuild with `npm run build`. A `NEXT_PUBLIC_` value is visible to every visitor, so never put secrets in one. The Stripe key is the publishable key for this reason; the secret key must never be set in this repo.

## Client variables (`NEXT_PUBLIC_`)

| Variable | Required | Default | What it controls |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:3000/api/v1` | Base URL of the backend API. Read by `src/lib/api/client.ts`, `src/lib/api/server.ts`, and `src/lib/api/services.ts` (avatar upload). |
| `NEXT_PUBLIC_SITE_URL` | No | `https://sorobanlard.com` | Public origin for canonical URLs, Open Graph, and the sitemap (`src/lib/seo.ts`). Set it per environment, such as preview or staging, so canonicals do not point at production. A trailing slash is removed. |
| `NEXT_PUBLIC_TWITTER_HANDLE` | No | unset | Twitter/X handle emitted as `twitter:site` in SEO metadata (`src/lib/seo.ts`, `src/app/layout.tsx`). When unset, no `twitter:site` tag is emitted. |
| `NEXT_PUBLIC_STELLAR_NETWORK` | No | `testnet` | Selects the Stellar network passphrase. Only the exact value `mainnet` selects the public network. Any other value silently uses testnet. See [stellar-integration.md](stellar-integration.md#network-configuration). |
| `NEXT_PUBLIC_STELLAR_RPC_URL` | For on-chain actions | none | Soroban RPC endpoint used to simulate, submit, and poll transactions (`src/lib/stellar/contract.ts`). Must be on the same network as the contract. |
| `NEXT_PUBLIC_CONTRACT_ID` | For on-chain actions | none | Soroban contract address (a 56-character strkey starting with `C`) that contract calls target (`src/lib/stellar/contract.ts`). |
| `NEXT_PUBLIC_USDC_ADDRESS` | For priced courses | none | Token contract passed as `tokenAddress` when registering a course (`src/app/dashboard/courses/create/page.tsx`, `src/app/dashboard/courses/[id]/page.tsx`). Must be a token contract on the same network. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | No | unset | Stripe publishable key (`src/lib/stripe/client.ts`). When unset, card payments are disabled and the checkout shows a notice. Use a `pk_test_` key outside production. |
| `NEXT_PUBLIC_PLATFORM_NAME` | No | none | Listed in `.env.example`, but no code in `src/` reads it at this commit. Setting it has no effect. |
| `NEXT_PUBLIC_IOS_APP_URL` | No | unset | iOS app store URL shown by the mobile app prompt (`src/app/providers.tsx`). When unset, the iOS link is omitted. |
| `NEXT_PUBLIC_ANDROID_APP_URL` | No | unset | Android app store URL shown by the mobile app prompt (`src/app/providers.tsx`). When unset, the Android link is omitted. |

## Server and build variables

| Variable | Required | Default | What it controls |
|---|---|---|---|
| `CSP_ENFORCE` | No | unset | Set to exactly `true` to send `Content-Security-Policy` as an enforced header. Any other value, or unset, sends `Content-Security-Policy-Report-Only` (`next.config.js`). Read at server startup, not in the browser. |
| `NODE_ENV` | Set by Next.js | `development` locally, `production` in builds | Gates development-only behaviour, such as web-vitals reporting (`src/lib/utils/reportWebVitals.ts`) and the service worker (`src/lib/pwa/register-service-worker.ts`). Do not set it by hand. |
| `NEXT_TELEMETRY_DISABLED` | No | unset | Set to `1` to turn off Next.js telemetry. CI sets it for the build job (`.github/workflows/ci.yml`). |

## Test and tooling variables

| Variable | Required | Default | What it controls |
|---|---|---|---|
| `CI` | No | unset | When set, Playwright fails on `test.only` (`forbidOnly`) and retries failed tests twice (`playwright.config.ts`). |
| `MOCK_API_PORT` | No | `3000` | Port for the mock backend used by E2E tests (`e2e/mock-api-server.mjs`). |

## Ports

- The dev server and `npm run start` both listen on port `3001` (`package.json`), which is why `NEXT_PUBLIC_SITE_URL` defaults to a local URL in `.env.example`.
- The default API URL expects a backend on port `3000`. The mock API for E2E tests also uses port `3000` unless `MOCK_API_PORT` changes it.

## Adding a new variable

1. Read it in code with a fallback, or document why it has none.
2. Add it to `.env.example` with a comment that says whether it is required.
3. Add a row to the table above.
4. Run `npm run test`. The `docs/configuration.md` test fails if a `NEXT_PUBLIC_` variable is read in `src/` or listed in `.env.example` without a row in this file.
