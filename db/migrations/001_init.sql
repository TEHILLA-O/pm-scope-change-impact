CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS people (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS change_requests (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS change_requests_status_idx ON change_requests ((document->>'status'));
CREATE INDEX IF NOT EXISTS change_requests_project_idx ON change_requests ((document->>'projectId'));

CREATE TABLE IF NOT EXISTS audit_entries (
  id text PRIMARY KEY,
  request_id text,
  document jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS audit_entries_request_idx ON audit_entries (request_id);

CREATE TABLE IF NOT EXISTS drafts (
  id text PRIMARY KEY,
  request_id text,
  document jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS drafts_request_idx ON drafts (request_id);

CREATE TABLE IF NOT EXISTS notion_pages (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS sheet_rows (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS security_events (
  id text PRIMARY KEY,
  document jsonb NOT NULL
);
