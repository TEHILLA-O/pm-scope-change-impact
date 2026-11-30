# Scope Change Impact Analysis

Harbor Pine is a fictional product studio. This desk reads an incoming change against the project that already exists, before anyone approves it.

A change arrives from the web form or from a Google Forms style webhook. The desk then computes a cost delta, a schedule delta from a critical path on the seeded task plan, and a resource load. It scores those effects, names four risks, and recommends approve, approve with conditions, defer, or reject. A person records the decision. The audit log keeps the note. Notion stores the page when a token is set. Slack and email stay as drafts until a person approves the send.

No environment variables are required. The sample studio, eight projects, and ten change requests load on first start.

## Workflow

```mermaid
flowchart LR
  A[Change request] --> B[Impact analysis]
  B --> C[Risk assessment]
  C --> D[Recommendation]
  D --> E[Approval]
  E --> F[(Notion decision log)]
  E --> G[Message drafts]
```

## Screenshots

![The desk, with the Meridian Bank reading and the studio queue](docs/screenshots/desk.png)

![Impact scores, risks, and the recommendation for CR 1842](docs/screenshots/reading.png)

![The critical path before and after the change](docs/screenshots/path.png)

![The same reading on a phone](docs/screenshots/mobile.png)

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other commands:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Environment

Copy `.env.example` if you want a real model or a real Notion database. With nothing set, wording comes from studio rules and decisions stay in the sample log.

| Variable | Purpose |
| --- | --- |
| `AI_PROVIDER` | `gemini`, `groq`, `openai`, or `rules`. If unset, the first key that exists is used. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini. Default model `gemini-2.5-flash`. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Groq. Default model `llama-3.3-70b-versatile`. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | OpenAI. Default model `gpt-4o-mini`. |
| `NOTION_TOKEN`, `NOTION_DATABASE_ID` | Create a page when a decision is recorded. |
| `NOTION_TITLE_PROPERTY` | Title property name. Defaults to `Name`. |
| `GOOGLE_FORMS_WEBHOOK_SECRET` | If set, the form webhook requires header `x-webhook-secret`. |
| `GOOGLE_SHEETS_ACCESS_TOKEN`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_RANGE` | Append a decision row. |
| `SLACK_BOT_TOKEN`, `SLACK_DEFAULT_CHANNEL` | Send a Slack draft after Approve send. |
| `GMAIL_ACCESS_TOKEN`, `GMAIL_FROM` | Send an email draft after Approve send. |
| `DESK_API_TOKEN` | If set, `/api` requires `Authorization: Bearer <token>`. The pages do not use it. |
| `SCOPE_DESK_URL` | Used by the n8n workflow, not by the app. |
| `SCOPE_STORE` | Set to `memory` to ignore the local `.data` file. |

## API

`GET /api` lists the routes. The main ones:

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Process health and which adapters are mocked. |
| GET | `/api/projects` | The eight baselines. |
| GET | `/api/projects/:id` | One project, its plan, and its requests. |
| GET | `/api/projects/:id/plan` | Critical path for the baseline. |
| GET | `/api/requests` | Requests. Optional `status` and `projectId`. |
| POST | `/api/requests` | Run the pipeline on a web form body. |
| GET | `/api/requests/:id` | One request, its audit, and its drafts. |
| POST | `/api/requests/:id/analyze` | Run the numbers again. |
| POST | `/api/requests/:id/decide` | Record approve, approve with conditions, defer, or reject. |
| GET | `/api/audit` | The audit log. |
| GET | `/api/drafts` | Slack and email drafts. |
| POST | `/api/drafts/:id/approve` | The human send step. |
| POST | `/api/integrations/google-forms` | Google Forms webhook. A sample body is in `docs/google-form-payload.json`. |
| POST | `/api/mcp` | Stateless MCP endpoint. Tools cover list, submit, ingest, and decide. |

A decision body looks like this:

```json
{
  "decision": "approve_with_conditions",
  "actor": "Amira Solano",
  "note": "Accepted with the date move and a change order."
}
```

## n8n

Import `n8n/workflow.json`. Set `SCOPE_DESK_URL`. The webhook posts a form payload into the desk. The weekday schedule lists incoming requests. Neither branch sends mail or chat.

## Case study

Harbor Pine is three weeks from the Meridian Bank pilot when the client asks for biometric login and a card controls area. The request lands as CR 1842.

The baseline critical path is 70 days: discovery, the design system, account flows, build, the quality pass, and the client pilot. Research sits beside that path with two days of slack. The change inserts card controls, 15 days, and build must wait for it, so the path becomes 85 days. Biometric login is added in parallel and does not move the date.

Cost rises by £32,400, which is 18 percent of the £180,000 budget. Contingency can cover £28,000 of that and leaves a gap. Team effort on the project rises 20 percent. Idris Okonkwo moves past full weekly capacity. Scope grows 25 percent, and both new areas are named, so scope risk stays low while delivery risk is high.

The desk recommends approval with conditions: a client change order for the gap, a written date move, relief for the overloaded role, and acceptance notes before build. A person can accept that reading, or override it. The audit log records the actor and the note. Slack and email remain drafts until someone presses Approve send.

CR 1831 is the override in the sample log. The desk would have approved vinyl mockups with conditions. The client partner rejected them because the label pulled the budget.

## Tests

`npm test` covers the critical path (including slack and cycles), the score curve, the Meridian worked example, the four recommendation outcomes, Google Forms mapping, and a check that rule wording contains no dashes.
