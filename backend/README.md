# My English Buddy — backend & admin

Next.js 16 (App Router) · Neon Postgres (Drizzle ORM) · Neon Managed Better Auth (@neon/auth) · Neon Object Storage (S3 API) · Azure AI Speech · OpenAI.

See `../SETUP.md` for accounts, keys and how to run it.

## Layout

```
src/
  app/api/auth/[...path]     Proxy to Neon Managed Better Auth (email OTP, Google); session in cookies
  app/api/v1/                Mobile API: me, catalog, home, reading, speaking, progress, words/audio, events
  app/api/admin/reports      CSV exports
  app/admin/                 Admin dashboard (login + pages under (dash)/), server actions in actions.ts
  db/                        Drizzle schema (learners-schema.ts: learners + staff; app-schema.ts)
  lib/domain/                Level rules, scoring, progress, access (entitlements), seed data
  lib/services/              Azure Speech, OpenAI, Neon Object Storage (storage.ts)
scripts/                     seed.ts, draft-passages.ts
```

## Mobile API (all need the Neon Auth session cookie except catalog)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/v1/catalog | Streams and level ladder |
| GET / PATCH / DELETE | /api/v1/me | Profile; set stream, name, daily goal; delete account |
| GET | /api/v1/home | Home tab: levels with status, passage previews, streak, XP, daily goal |
| GET | /api/v1/reading/:level | Passage for the learner's stream, with AI audio and word timings |
| POST | /api/v1/reading/attempts | Start an attempt `{ level }` |
| POST | /api/v1/reading/attempts/:id/paragraphs/:index | Score one paragraph (multipart `audio`, WAV 16 kHz mono) |
| POST | /api/v1/reading/attempts/:id/complete | Final score, pass check, level-up, XP, streak |
| GET | /api/v1/words/audio?word= | AI pronunciation of a word |
| GET | /api/v1/speaking | Speaking levels with status |
| GET | /api/v1/speaking/:level | Task, progress and recent answers |
| POST | /api/v1/speaking/:level/attempts | Score an answer (multipart `audio`, `prompt`) |
| GET | /api/v1/progress | Progress tab data |
| POST | /api/v1/events | Analytics events `{ events: [{ name, props }] }` |

Payments are not built: `entitlements` rows (source `admin_grant`) open paid levels; the payments module will add rows with source `play_purchase`.
