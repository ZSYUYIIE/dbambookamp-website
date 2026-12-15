-- People who signed in with Google but are not registered can ask for access.
-- A request is removed when an administrator approves or declines it, and after 30 days.
CREATE TABLE access_requests (email TEXT PRIMARY KEY, requested_at TEXT NOT NULL);
