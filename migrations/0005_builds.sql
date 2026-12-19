CREATE TABLE builds (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, author TEXT NOT NULL,
 kind TEXT NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 decided INTEGER
);
CREATE INDEX builds_status ON builds(status,created);
CREATE INDEX builds_owner ON builds(owner,created);
