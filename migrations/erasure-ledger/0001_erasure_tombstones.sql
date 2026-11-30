CREATE TABLE erasure_tombstones (
  event_id TEXT PRIMARY KEY NOT NULL,
  command_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'USER_DELETED', 'LOCATION_COLLECTION_REVOKED', 'LOCATION_SHARING_REVOKED'
  )),
  occurred_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMMITTED'))
) STRICT;

CREATE INDEX erasure_tombstones_occurred_at_idx ON erasure_tombstones(occurred_at);
