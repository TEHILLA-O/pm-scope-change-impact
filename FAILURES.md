# Known limits

These are limits of this desk, not stories about outages.

* The critical path is finish to start only. There are no calendars, no lags, no resource leveling, and no partial days. A "day" on the plan is added to the published finish as a calendar day.
* Cost is the figure written on the request. The desk does not build a bottom up estimate from rates and hours.
* Resource load is the weekly hour delta on the request, added to each person's current commitment across the eight projects. It ignores leave, meetings, and work outside this studio.
* Scope percent is new deliverable weight divided by the baseline weight. It is not a count of screens or a story point total.
* Impact scores use a fixed saturating curve. They are a shared language for the studio, not a calibrated forecast.
* Risk levels are thresholds on those same figures. Two people can disagree with a threshold and both be reasonable.
* The recommendation is chosen by those rules. A connected model may rewrite the summary, the reasons, and the client note. If the model is missing, slow, or returns JSON that fails validation, the studio rules keep the wording. The model is not allowed to change the numbers or the decision.
* Without `DATABASE_URL`, the sample log lives in memory and, when the disk is writable, in `.data/store.json`. A host that cannot write that file, including a fresh serverless instance, starts again from the sample. With `DATABASE_URL`, Postgres keeps people, projects, requests, the audit log, drafts, and the access log across a cold start. The first empty database is seeded once. Notion is an extra copy of each decision when `NOTION_TOKEN` and `NOTION_DATABASE_ID` are set. The Notion database needs a title property, named `Name` unless `NOTION_TITLE_PROPERTY` says otherwise.
* Google Forms has no official push webhook. The adapter expects a relay such as Apps Script or the included n8n workflow, posting the field names in `docs/google-form-payload.json`.
* Sign in is one shared admin password and an optional reviewer password. It is not a per person account, and it is not an email magic link, because that needs a mail provider. When `ADMIN_PASSWORD` is unset, the pages stay read only and say so. A signed session lasts twelve hours in an httpOnly cookie.
* Write routes and the MCP endpoint refuse changes unless `DESK_API_TOKEN` matches or a signed session is allowed to write. Reads stay public. Rate limits are counted in each server process, so two instances do not share a counter.
* The content security policy allows inline scripts and styles, because this Next app does not attach a nonce. Frames, objects, and other origins are blocked. HSTS is sent only when `NODE_ENV` is production.
* The desk does not accept file uploads. JSON bodies over 64 KB are refused, and a write must send `application/json`.
* Sentry receives a server side message when `SENTRY_DSN` is set. The browser reports only a fixed sentence to `/api/client-error`. Stack traces are not returned to the client.
* TLS to a hosted Postgres verifies the certificate. If a free pooler fails that check, the connection string can add `sslmode=no-verify`. Localhost skips TLS.
* Slack and Gmail send only after Approve send, and only when their tokens are present. Otherwise the click files the message in the demo outbox and says so.
* Sheets append uses a bearer token you supply. There is no refresh flow in this app.
* The form can extend one task, insert one new task, and name two people. Richer edits belong in a later version. The sample requests were authored with the full engine, so they can carry more than the form.
* Currency is pounds. There is no conversion.
* The heat map places each risk on a 3 by 3 grid from its level. It is not a Monte Carlo, and two medium risks can share a cell. The words next to the grid are the record.
