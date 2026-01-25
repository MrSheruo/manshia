CREATE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS audit_logs_entity_entity_id_created_at_idx
  ON audit_logs(entity, entity_id, created_at);

CREATE INDEX IF NOT EXISTS polls_created_by_idx ON polls(created_by);

CREATE INDEX IF NOT EXISTS votes_user_poll_idx ON votes(user_id, poll_id);
