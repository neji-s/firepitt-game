-- One row per shift started, so the server knows when it began and what was scored.
CREATE TABLE shift_passes (
  id TEXT PRIMARY KEY,
  device TEXT NOT NULL,
  shift TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  score INTEGER
);
CREATE INDEX shift_passes_started ON shift_passes (started_at);

-- mode is fixed when the code is created. Nothing ever updates it, so a test code can't become a real one.
CREATE TABLE rewards (
  code TEXT PRIMARY KEY,
  reward TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  redeemed_at INTEGER,
  device TEXT,
  pass_id TEXT NOT NULL UNIQUE,
  shift TEXT NOT NULL,
  score INTEGER NOT NULL
);
-- One reward per device, per mode. Enforced by the database, so two taps at once can't create two.
CREATE UNIQUE INDEX rewards_one_per_device ON rewards (mode, device) WHERE device IS NOT NULL;
CREATE INDEX rewards_totals ON rewards (mode, reward, status);
CREATE TRIGGER rewards_mode_is_permanent BEFORE UPDATE OF mode ON rewards
WHEN NEW.mode <> OLD.mode BEGIN SELECT RAISE(ABORT, 'mode cannot change'); END;

CREATE TABLE staff_sessions (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY,
  who TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX login_attempts_at ON login_attempts (at);
