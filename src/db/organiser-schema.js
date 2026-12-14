module.exports = `
CREATE TABLE IF NOT EXISTS organisers (
  user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  org_name     TEXT    NOT NULL,
  created_at   INTEGER NOT NULL
);
`;
