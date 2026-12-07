# TomasBaenaFinalV2 — Scope

Personal portfolio site **and content platform**: projects, ideas, pictures, and a way
to get in touch. Visitors read; the owner writes through an admin UI.

Stack: **Next.js (App Router) + TypeScript**, with a database, authentication, and a
CMS UI. Exact providers are **OPEN** (§7) — this document records requirements and
the decisions they force, not a stack chosen on the owner's behalf.

Status: draft v2. Supersedes v1, which incorrectly listed auth, a database, and a CMS
as non-goals.

---

## 1. Requirements (from the owner)

| # | Requirement | Horizon |
|---|---|---|
| R1 | Authentication | now |
| R2 | Database | now |
| R3 | CMS UI for authoring ideas, projects, pictures | now |
| R4 | Newsletter | future — schema must allow it |
| R5 | Comments | future — schema must allow it |
| R6 | Interactive graphics layer | now |
| R7 | Animated/3D presentation of projects and pictures | now |

R4/R5 are not built now, but the data model is designed so they don't require a
migration that breaks existing rows.

## 2. What R1–R3 cost, stated plainly

A statically exported portfolio is days. Auth + database + admin UI + media upload is
weeks to months, and it brings obligations a static site never has:

- session and password handling, or a third party that owns it,
- migrations and backups,
- role checks on every admin route *and* every mutation (UI hiding is not security),
- upload validation: type, size, dimensions, and strips of EXIF/metadata,
- rate limiting on the public write endpoints that comments and newsletter will add.

R4 and R5 additionally bring moderation, spam control, and email deliverability
(double opt-in, unsubscribe, bounce handling).

## 3. Non-goals

No e-commerce, no i18n, no multi-tenant organizations, no real-time collaboration.
No page builder and no admin-authored arbitrary layouts: custom project pages are
committed code selected by a field (D4). Comments and newsletter are deferred,
not cancelled.

## 4. Page map

| Route | Access | Purpose |
|---|---|---|
| `/` | public | Hero + graphics accent, featured projects, latest ideas, contact CTA |
| `/projects`, `/projects/[slug]` | public | Index and case study |
| `/ideas`, `/ideas/[slug]` | public | Written posts |
| `/pictures` | public | Gallery grid + lightbox |
| `/about` | public | Bio, timeline, contact |
| `/login` | public | Sign in (owner, and commenters later) |
| `/admin` | owner | Dashboard |
| `/admin/projects`, `/admin/ideas`, `/admin/pictures` | owner | CRUD lists + editors |
| `/admin/media` | owner | Upload and pick images |
| `/admin/subscribers` | owner | Deferred with R4 |
| `/admin/comments` | owner | Deferred with R5 |
| `/api/auth/*` | public | Session endpoints (shape depends on provider) |
| `/api/upload` | owner | Signed uploads |
| `/api/comments` | public | Deferred |
| `/api/subscribe` | public | Deferred |

## 5. Data model (draft)

Sketch, to be finalised with the ORM/migration tool:

- `users` — id, email, name, role (`owner` | `reader`), password hash or provider id
- `sessions` — only if self-managed auth
- `posts` — one table with `kind` (`project` | `idea`), slug, title, summary, body
  (Markdown), `layout` (null = default template, otherwise a key in the code layout
  registry), status (`draft` | `published`), published_at, author_id, cover_media_id
- `projects` — post_id, role, stack[], repo_url, live_url, featured
- `media` — id, storage_key, mime, width, height, alt, blurhash, uploaded_by
- `pictures` — post_id + media_id + taken_at + location
- `tags`, `post_tags`
- `subscribers` — email, confirmed_at, unsubscribed_at *(R4, created early, unused)*
- `comments` — post_id, author, body, status (`pending` | `approved` | `spam`),
  parent_id *(R5, created early, unused)*

## 6. Architecture constraints (independent of provider choice)

- **Public pages stay fast**: content read from the database at build/revalidate time,
  served as static HTML, revalidated on publish. DB reads must not happen per visitor.
- **Security is server-side**: every admin mutation checks the session and role on the
  server. The admin UI hiding a button is not an access control.
- **Uploads go to object storage**, not the database and not the app server's disk:
  presigned URLs, size/type limits enforced on both sides, metadata stripped.
- **Graphics stay a bounded island**: one client component, `ssr: false`, mounted on
  IntersectionObserver, `prefers-reduced-motion` and no-WebGL fallbacks, ≤ 300 KB gz JS
  for the scene chunk, ≤ 2 MB scene assets.
- **Migrations are versioned** and run in CI, never applied by hand in production.

## 7. Decisions

### Decided

| # | Decision | Date | Consequences |
|---|---|---|---|
| D1 | **Build the CMS UI** — no Payload, Directus, Strapi, or Sanity | 2026-11-29 | Auth, sessions, CRUD screens, uploads, validation, and access control are ours to write. Admin lives at `/admin` in this repo. |
| D2 | **Owner-only authentication** — no reader accounts | 2026-11-29 | One `owner` user row. `users.role` stays in the schema but only `owner` is used until comments (R5) need readers. Auth is a lock, not a product: no sign-up, no email verification, no password-reset UI — a script rotates the password. |

### Consequences of D1–D2

- Credentials auth, self-hosted: password hash + session record or signed cookie.
  No third-party identity provider.
- Admin is server actions / route handlers with a role check on **every mutation**,
  not just on the page.
- Media upload is ours: presigned upload, MIME and size validation, dimension
  extraction, metadata stripping.
- Editor type is now a real decision — it is the most expensive part of a custom admin.

### Open

| # | Decision | Blocks |
|---|---|---|
| D6 | Domain name | Launch |

### Decided — runtime (2026-11-29)

| # | Decision | Consequences |
|---|---|---|
| D3 | **Cloudflare Workers via vinext + Neon Postgres + R2** | Next.js runs through vinext (Vite-based Next.js reimplementation, Cloudflare's current default; accepted risk: some Next features lag). Database is Postgres, not D1, so portability survives. |
| D5 | **Cloudflare R2** for media, following D3 | Zero egress. Presigned uploads from the admin; objects served through a custom domain. |

Runtime consequences:

- ORM: Drizzle on the Postgres driver, migrations versioned and run in CI.
- Workers have no TCP sockets, so Postgres is reached through Neon's HTTP driver.
- Deploy: Workers Builds from this repo. Static asset requests are free and unmetered;
  the 100k/day Worker request limit applies only to dynamic requests.
- Cloudflare Access in front of `/admin` as a second lock (free ≤ 50 users) — the
  app-level session and role check is still mandatory.
- Turnstile on the contact form now and on comments later.

### Decided — authoring (2026-11-29)

| # | Decision | Consequences |
|---|---|---|
| D4 | **Markdown bodies** in the admin, plus **code-registered custom layouts** | Ordinary projects and ideas render through one Markdown → HTML pipeline. A project may set `layout` to a key in `lib/layouts.ts`; that component is committed code and needs a deploy. |

Authoring consequences:

- Markdown is stored as text and rendered server-side. Raw HTML is not passed through.
- A custom layout receives the project record (title, summary, stack, links, gallery) as
  props, so its content still comes from the CMS.
- No runtime MDX compilation, no page builder, and no admin path that writes executable
  code. This is a permanent non-goal, not a deferral.

### Decided — audience (2026-11-30)

| # | Decision | Consequences |
|---|---|---|
| D6 | **Personal space, owner first** | A visitor is a welcome guest, not a lead. No "hire me" framing, no case-study funnel, no conversion goals. Writing and images get room; the home page shows all three content types. Interactive experiments are in scope because they belong to the space, not because they sell. |

## 8. Milestones

| # | Deliverable | Exit criteria |
|---|---|---|
| M0 | Decisions in §7 | Written down here |
| M1 | Next.js skeleton deployed | Routes stubbed, deploy pipeline green |
| M2 | Database + migrations | Schema applied, migration runs in CI |
| M3 | Auth + roles | Owner can sign in; admin routes reject non-owners server-side |
| M4 | CMS UI | Create/edit/publish a project, an idea, and a picture; upload an image |
| M5 | Public pages from DB | Pages revalidate on publish; no per-visitor DB reads |
| M6 | Graphics + gallery | Scene within budget; lightbox; no layout shift |
| M7 | Launch | OG card verified in a chat app, analytics live |
| M8 | Deferred: newsletter, comments | Built after launch, schema already allows them |

## 9. Known limitations

- Unknown `[slug]` URLs return `200` with the not-found UI plus `noindex`, not a `404`
  status. Cache Components streams the shell before the check runs, and Next documents
  that a request-time `notFound()` cannot change the status. Fix at M5 with `proxy.ts`
  verifying the slug before streaming; it waits on the DB-backed store, since the file
  store is not readable at the edge.

## 10. Definition of done

Signed-in owner can publish a project, an idea, and a picture without touching code.
A visitor can read all three, share a link that unfurls correctly, and reach the owner.
No admin route or mutation is reachable without the owner's session.
