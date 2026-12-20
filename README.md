# Copperkettle Coffee Club: a fictional company for learning Ada

> **Everything here is invented.** Copperkettle, its coffees, prices, policies, customers and orders are fake.
> The site says so on every page. Nothing can be bought and no payment is taken.

A complete practice company to connect to an Ada AI Agent:

| Part | Where | What it's for in Ada |
|---|---|---|
| Storefront: home, `/shop`, `/plans` | public | realistic context for the chat widget |
| **Help Center: 104 articles** at `/help` | public | **Knowledge** (web import), Audiences, multilingual, fixing bad content |
| **My Account** at `/account` (demo sign-in, no passwords) | public, not indexed | customers skip, pause, order and request refunds; signed-in details go to Ada as **metaFields** |
| **Care console** at `/console` | password | the human "CSR" side: see customers, approve refunds, change order status, read handoff tickets |
| **API** at `/api/*` | bearer token | **API tools** and **Playbooks** (order status, skip, pause, refunds, handoff tickets) |
| **Supabase database** | your Supabase project | 50 fake customers, 33 subscriptions, ~77 orders, refunds, tickets |

Docs in this repo:
- [`docs/api.md`](docs/api.md): every endpoint, with a ready-to-copy Ada API tool setup for each.
- [`docs/demo-customers.md`](docs/demo-customers.md): the 8 scenario customers to test with.
- [`docs/ada-exercises.md`](docs/ada-exercises.md): guided exercises, from Knowledge to Playbooks and handoffs.
- [`docs/company-facts.md`](docs/company-facts.md): the company's "true" policies (use it to check answers).

---

## Setup: GitHub → Supabase → Vercel (about 20 minutes)

### 1. GitHub
The code lives in a GitHub repository, so every change has a version history and Vercel redeploys automatically on every push.
1. Create the repository (any name, e.g. `copperkettle-demo`; private is fine).
2. Push this code to it, or let Claude push it for you.
3. To change an article later, edit its Markdown file in `content/articles/<category>/<slug>.md` (GitHub's web editor works) and commit. Vercel redeploys within about a minute; then press **Sync now** on the source in Ada.

### 2. Supabase (the database)
1. Go to supabase.com → **New project**. Pick any name and region and set a database password (keep it to yourself).
2. When the project is ready, open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
3. New query again: paste [`supabase/seed.sql`](supabase/seed.sql) and **Run**. This loads the 50 fake customers.
   *Run `seed.sql` again at any time to reset all demo data. Dates are relative to the day you run it, so orders always look recent.*
4. Open **Project Settings → API** (or the **Connect** button) and copy:
   - the **Project URL** → this is `SUPABASE_URL`
   - the **secret key** (older projects: `service_role` key) → this is `SUPABASE_SERVICE_ROLE_KEY`. It is a server-side secret: only paste it into Vercel, never into a page, chat or commit.

Row Level Security is on for every table and there are no public policies, so the database can only be reached through this app's server code.

### 3. Vercel (the website)
1. Go to vercel.com → **Add New → Project** → import the GitHub repository. Framework is detected as Next.js; keep the defaults.
2. Before clicking Deploy, open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | from Supabase step 4 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from Supabase step 4 |
   | `ADA_API_TOKEN` | a long random string you make up (e.g. from a password manager) |
   | `CONSOLE_PASSWORD` | a password for `/console` |
   | `NEXT_PUBLIC_ADA_HANDLE` | leave empty for now (step 4 below) |

3. Click **Deploy**. You get a production address like `https://copperkettle-demo.vercel.app`.
4. **Make sure the site is public:** open the production address in a private/incognito window. If Vercel asks you to log in, go to **Settings → Deployment Protection** and turn off **Vercel Authentication** for production. Ada's crawler can't read pages behind a login.
5. Check:
   - `https://<your-site>/help` shows the Help Center
   - `https://<your-site>/api/health` shows `{"ok":true,...}`
   - `https://<your-site>/console` asks for a password, and after signing in shows the customers

### 4. Ada
Use a sandbox or learning AI Agent, not one that serves real customers.
1. **Knowledge:** Config → AI Agent → Knowledge → **Add source → Website**.
   - Content: *Every webpage starting from one URL* → `https://<your-site>/help`
     (Ada only imports pages whose address starts with this URL, so this imports exactly the help center:
     `/help`, the 9 category pages and the 104 articles at `/help/<category>/<slug>`.)
   - Then wait for the first sync to finish (articles show in the list).
2. **API tools:** Config → AI Agent → Tools → **Manage tokens → New token** → Static value = your `ADA_API_TOKEN`. Then create tools as described in [`docs/api.md`](docs/api.md).
3. **Chat widget on the site:** in Vercel set `NEXT_PUBLIC_ADA_HANDLE` to your AI Agent's handle, then **Deployments → Redeploy**. A chat button appears on every page. When a demo customer is signed in at `/account`, the widget passes `email`, `customer_id`, `first_name` and `is_copper_club` to Ada as metaFields.
4. Work through [`docs/ada-exercises.md`](docs/ada-exercises.md).

---

## Run it on your computer (optional)
```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```
`npm run check:articles` checks every article's front matter, size (Ada's limit is 100KB per article) and internal links.
`node scripts/generate-seed.mjs` regenerates `supabase/seed.sql` if you change the fake data.

## Project layout
```
content/articles/<category>/<slug>.md   the 104 help articles (Markdown + front matter)
app/                                     Next.js pages: storefront, help center, account, console, API routes
lib/ops.js                               business rules (skip limits, cutoffs, refund window...) shared by API, account and console
supabase/schema.sql, seed.sql            database tables and fake data
docs/                                    company facts, API reference, exercises
```

### Article front matter
```yaml
title: "How do I skip a delivery?"
category: subscriptions
summary: "One sentence."
audience: everyone        # or copper-club (set the matching Audience in Ada yourself)
lang: en                  # es / fr for the multilingual folder
updated: 2026-11-14
```
