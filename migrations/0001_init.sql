-- One row per site you measure. Ids are never reused, so late visits of a deleted site stay out of a new one.
CREATE TABLE sites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host TEXT NOT NULL UNIQUE,
  public INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);

-- The random value that turns an address into a visitor code. Only the current day is kept.
CREATE TABLE salts (
  day INTEGER PRIMARY KEY,
  salt TEXT NOT NULL
);

-- A visit ends after 30 minutes without activity.
CREATE TABLE visits (
  id INTEGER PRIMARY KEY,
  site INTEGER NOT NULL,
  visitor TEXT NOT NULL,
  start INTEGER NOT NULL,
  last INTEGER NOT NULL,
  views INTEGER NOT NULL,
  events INTEGER NOT NULL,
  entry TEXT NOT NULL,
  exit TEXT NOT NULL,
  source TEXT NOT NULL,
  referrer TEXT NOT NULL,
  medium TEXT NOT NULL,
  campaign TEXT NOT NULL,
  country TEXT NOT NULL,
  device TEXT NOT NULL,
  browser TEXT NOT NULL,
  os TEXT NOT NULL
);
CREATE INDEX visits_site ON visits (site, start);
CREATE INDEX visits_visitor ON visits (visitor);

-- Page views (empty name) and events.
CREATE TABLE hits (
  id INTEGER PRIMARY KEY,
  site INTEGER NOT NULL,
  visit INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  path TEXT NOT NULL,
  name TEXT NOT NULL,
  props TEXT NOT NULL
);
CREATE INDEX hits_site ON hits (site, ts);

-- Panel access.
CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
) WITHOUT ROWID;

