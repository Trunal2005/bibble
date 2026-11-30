# Roadmap forks

Forks use fresh cryptographic UUIDs for maps, nodes and edges, remap all valid endpoints, and keep independent resource objects. New maps have no expected version until the save RPC acknowledges version 1. A failed save never reports a completed fork. UI callers use the current account/guest cache key.

Lineage is a stable source identifier in `forked_from`, including code-defined templates. A foreign key to learning_maps cannot represent these templates because they do not have database rows; imposing it breaks the first fork. Original lineage is preserved across further forks. Existing snapshots and OCC behavior are retained by the migration. Template editor entry points direct learners to fork, and persistence rejects writes using reserved sample IDs.

Validation: complete unit suite plus focused cloning failure/acknowledgement checks; real disposable PostgreSQL tests in supabase/tests/map-forking.sql verify independent owners can fork the same code-defined template, RLS, atomic history/restore, retention and rollback. Hosted Supabase was not accessed. Apply the lineage migration before deploying its client.
