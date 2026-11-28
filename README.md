# Recruiter Scout

Recruiter Scout is an AI-powered research and outreach workspace for Vaultio.tech. It identifies recruitment firms and staffing agencies with active technical, product, or marketing placement needs, then drafts role-specific Vaultio outreach.

**Live app:** [scout.vaultio.site](https://scout.vaultio.site)

## What it does

- Finds recruitment firms and staffing agencies using Apollo, broad web search, Trustpilot, Clutch, LinkedIn, Indeed, Glassdoor, and staffing-industry directories/news.
- Researches companies, roles, and hiring contacts, with optional contact and email enrichment providers.
- Saves scouted companies, sourced contacts, and source-provider history in your Supabase project; review records in the Contact database.
- Applies Vaultio's recruiter-customer criteria, ranks firms by verified placement and technical-screening needs, and shows linked evidence from company sites and public sources. Review ratings and comments are context, not proof of fit.
- Drafts role-specific pitches for review; outreach is sent only after a separate, explicit approval.
- Keeps chat threads in the browser's local storage. Threads are local to the browser and are not synced between devices. Contact records and delivery events are stored in Supabase.

Search results depend on the connected data providers and publicly available information. LinkedIn and other job sites may limit access or change their pages, so coverage can vary.

## Scouting workflow and ICP

The ideal customer is a recruitment firm, staffing agency, or talent-as-a-service team that verifies candidates before interviews or client submissions. Vaultio prioritizes software-engineering and AI/ML screening needs, followed by product and marketing. A qualifying firm has an active recruiting workflow and at least one relevant live role or comparable placement need.

Results rank by evidence of a screening need rather than company size or prominence: repeated or multiple software-engineering/AI roles rank first, followed by senior technical roles, then other product or marketing needs. Junior, entry-level, graduate, internship, design-only, sales-only, and analyst-only roles do not qualify. The UI presents ranked company cards first; select companies to reveal named contact options, then select contacts to request individualized drafts. Nothing is sent until you explicitly approve sending in a separate message.

## Development

You need Node.js and npm.

```sh
git clone <repository-url>
cd <repository-directory>
npm install
npm run dev
```

The development server prints its local URL when it starts. To check the production build and lint the project, run:

```sh
npm test
npm run build
npm run lint
```

For Cloudflare Workers Builds, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command. The Wrangler configuration deploys the generated `.output/server` bundle and `.output/public` assets; deploying the raw TanStack source entry directly does not work.

## Configuration

Set server-side credentials in your local environment or deployment environment. Never commit API keys or passwords.
Copy `.env.example` to `.env` and fill in the values from the Supabase project you own. The server role key must remain server-side; never add it to a `VITE_` variable or browser code.
Chat and email-sourcing use Meta Model API (`muse-spark-1.3`). Set `MODEL_API_KEY` as an encrypted Cloudflare Worker secret with `npx wrangler secret put MODEL_API_KEY`; do not add it under `vars` in `wrangler.jsonc`.
Email sending is enabled through Resend after the user reviews a draft and explicitly approves sending in a separate message. Store `RESEND_API_KEY` as an encrypted Cloudflare Worker secret with `npx wrangler secret put RESEND_API_KEY`; do not add it under `vars` in `wrangler.jsonc`. Delivery status checks also use Resend.
Email verification is optional. Configure `REOON_API_KEY`, `ZEROBOUNCE_API_KEY`, or reuse `HUNTER_API_KEY` as encrypted Worker secrets with `npx wrangler secret put REOON_API_KEY` and `npx wrangler secret put ZEROBOUNCE_API_KEY`; do not add provider keys under `vars`.

| Variable                                                | Purpose                                                                                            |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `SUPABASE_PROJECT_ID`                                   | Supabase project reference.                                                                        |
| `SUPABASE_URL`                                          | URL for the Supabase project you control.                                                          |
| `SUPABASE_SERVICE_ROLE_KEY`                             | Server-only key for storing sourced records and email events. Never expose it to the browser.      |
| `SUPABASE_PUBLISHABLE_KEY`                              | Public key used by server-side auth middleware.                                                    |
| `VITE_SUPABASE_PROJECT_ID`                              | Project reference used by browser-side auth storage.                                               |
| `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` | Optional browser-side Supabase settings; use only the public key here, never the service-role key. |
| `APP_ACCESS_PASSWORD`                                   | Required to unlock the password-protected app.                                                     |
| `MODEL_API_KEY`                                         | Cloudflare secret for Meta Model API chat and email-sourcing (`muse-spark-1.3`).                   |
| `APOLLO_API_KEY`                                        | Company discovery and contact lookup.                                                              |
| `FIRECRAWL_API_KEY`                                     | Public web search and page scraping.                                                               |
| `RESEND_API_KEY`                                        | Cloudflare secret used to send emails and read email status through Resend.                        |
| `REOON_API_KEY`                                         | Optional server-side email verification key.                                                       |
| `ZEROBOUNCE_API_KEY`                                    | Optional server-side email verification key; sent using a POST body.                               |
| `CC_NUEL_ENABLED`                                       | Optional; controls the default CC to `nuel@vaultio.tech` when sending. Defaults to `true`.         |
| `RESEND_WEBHOOK_SECRET`                                 | Required to verify Resend delivery webhook signatures.                                             |

Additional enrichment integrations are available through `FULLENRICH_API_KEY`, `LUSHA_API_KEY`, `HUNTER_API_KEY`, `REOON_API_KEY`, `ZEROBOUNCE_API_KEY`, `PROSPEO_API_KEY`, `PEOPLE_DATA_LABS_API_KEY`, and `TOMBA_API_KEY` plus `TOMBA_SECRET_KEY`. These are optional; configure only the providers you intend to use. The pattern-based work-email lookup tries configured validators in ZeroBounce, Reoon, then Hunter order; guessed or inconclusive results are not exposed as sendable contact emails.

Apply the SQL files in `supabase/migrations/` to your Supabase project in filename order (or run the scouting migrations in the Supabase SQL Editor). The scouting schema keeps companies, contacts, and source observations in separate tables; it caches learned company email patterns, records opt-outs, and links email delivery events to contacts. Contacts are not marked eligible for commercialization automatically; a lawful basis and a separate review are required. Only the trusted server role can access these tables. Use provider data only in accordance with the provider's terms and applicable privacy requirements.

The app access password now creates a signed, `HttpOnly` session cookie. Configure `APP_ACCESS_PASSWORD` before opening the app; protected chat, contact, and delivery endpoints reject requests without a valid session.

## Tech stack

- React and TanStack Start with Vite
- AI SDK for streaming chat and tool use
- Meta Model API for chat and email-sourcing
- Apollo, Firecrawl, and optional enrichment providers for company and contact research
- Resend for approved email delivery
