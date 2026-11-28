
## What we're building

An AI-powered chat agent that helps you find recruitment firms and staffing agencies with active software-engineering, AI/ML, product, or marketing placement needs, then drafts a personalized Vaultio pitch for each one.

Since you skipped the clarifying questions, I'm making these defaults — flag any you want changed:

- **Vaultio pitch**: Vaultio verifies candidate skills before interviews and client submissions. It fits around existing ATS and recruiting workflows and can start with one live role.
- **Conversation shape**: threaded (sidebar of past searches), each thread has its own URL.
- **Storage**: Lovable Cloud database (so leads persist across devices and you can revisit them).
- **Data source**: Firecrawl (web search + scraping). Official APIs don't exist for Wellfound/F6S/LinkedIn job listings, so the agent will search and scrape public listing pages. LinkedIn aggressively blocks scrapers — coverage there will be best-effort via Google search results rather than direct scraping.

## How it works

1. You ask the agent something like *"Find technical staffing agencies with active AI or backend engineering roles"*.
2. Agent uses Apollo and Firecrawl to search the open web, Trustpilot, Clutch, LinkedIn, Indeed, Glassdoor, and staffing-industry directories/news.
3. For each hit, it cross-checks the firm's own site, recruiting workflow, live placement needs, firm type, and decision-makers. Review sentiment is contextual rather than a qualification rule.
4. Filters to recruitment firms, staffing agencies, or talent-as-a-service teams with relevant live technical, product, or marketing needs.
5. Saves leads to a database table, displays them as cards in chat.
6. For any lead, you can click "Draft pitch" and the agent generates a personalized Vaultio outreach message.

## Stack

- **Frontend**: TanStack Start, AI Elements chat UI (Conversation, Message, PromptInput, Tool, Shimmer), threaded routes at `/$threadId`.
- **Backend**: TanStack server route `/api/chat` using AI SDK `streamText` with tools.
- **AI**: Lovable AI Gateway, default model `google/gemini-3-flash-preview`.
- **Data**: Firecrawl connector (search + scrape) for sourcing; AI for extraction and pitch drafting.
- **DB**: Lovable Cloud tables — `threads`, `messages`, `leads` (scoped to authenticated user with RLS).
- **Auth**: required so leads persist per user.

## Agent tools

- `search_startups(query, source)` — Firecrawl search across web, review, professional-network, job, and staffing-industry sources.
- `scrape_company(url)` — Firecrawl scrape + AI structured extraction (name, stage, size, funding, roles).
- `save_lead(...)` — insert into `leads` table.
- `list_leads(filters)` — query saved leads.
- `draft_pitch(leadId)` — generate personalized Vaultio outreach.

## Pages

- `/login` — auth.
- `/` — redirect to most recent or new thread.
- `/$threadId` — threaded chat with sidebar (thread list + new thread + leads view).
- `/settings` — edit Vaultio pitch template and ICP filters.

## What I'll need from you after build

- Connect the **Firecrawl** connector (one click in Connectors panel).
- Paste a real Vaultio description so pitches don't use the placeholder.

## Caveats

- LinkedIn scraping is unreliable by design; expect partial results from that source.
- Wellfound/F6S also rate-limit; the agent will be polite and may need retries.
- This is a research/outreach assistant, not a guaranteed lead database — quality depends on what's publicly listed.
