import Database from 'better-sqlite3';

export type Db = Database.Database;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name          TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('employee', 'admin'))
  );

  CREATE TABLE IF NOT EXISTS desks (
    id          INTEGER PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE,
    floor       INTEGER NOT NULL CHECK (floor BETWEEN 1 AND 3),
    has_monitor INTEGER NOT NULL,
    near_window INTEGER NOT NULL,
    is_active   INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id         INTEGER PRIMARY KEY,
    desk_id    INTEGER NOT NULL REFERENCES desks (id),
    user_id    INTEGER NOT NULL REFERENCES users (id),
    date       TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
    created_at TEXT NOT NULL
  );

  -- BR-3 i BR-4 pilnuje baza: anulowane rezerwacje nie blokują terminu.
  CREATE UNIQUE INDEX IF NOT EXISTS uq_active_desk_date
    ON bookings (desk_id, date) WHERE status = 'active';
  CREATE UNIQUE INDEX IF NOT EXISTS uq_active_user_date
    ON bookings (user_id, date) WHERE status = 'active';
`;

export function openDb(path = ':memory:'): Db {
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}
