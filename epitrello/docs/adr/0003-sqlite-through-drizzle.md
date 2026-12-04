# SQLite through Drizzle, migrated at start-up

EpiTrello keeps its users, boards, lists, cards and members in one **SQLite** database, opened with
Bun's `bun:sqlite` driver and reached through **Drizzle ORM 0.45.4**, pinned to that exact version.
The server applies Drizzle's migrations itself when it starts, before it listens, and migrations only
go forward.

SQLite fits one server process on one NixOS host: the data is one file in the service's state
directory, development has nothing to run, and each test opens its own `:memory:` database through
the same migrations as the host. Drizzle declares the schema once in TypeScript, types every query
from it, and has drizzle-kit write each schema change as a SQL migration that is reviewed and
committed. Its 0.45.4 package ships a `bun-sqlite` driver with its own `migrate()`.

## Considered options

- **PostgreSQL** (18.7 in the pinned nixpkgs, with `services.postgresql`): concurrent writers,
  `LISTEN/NOTIFY` and `pg_dump`, at the cost of a server to run in development and in CI, which every
  test would share or reset. Nothing in the MVP needs more than one process writing.
- **Plain SQL on `bun:sqlite`**: no dependency, but every query's types kept in step with the schema by
  hand.
- **Drizzle 1.0.0-rc.6**: a second release candidate under the server, beside Elysia's.
- **Kysely 0.29.9**: a typed query builder with its own migrator, whose SQLite dialect is written for
  better-sqlite3's interface; whether `bun:sqlite` fits it was not established.
- **Migrations in a separate systemd unit, or by hand**, and **down migrations**: a second path to
  keep working, and down steps that are rarely run until they are needed.

## Consequences

- The data lives with one process on one host. Moving to PostgreSQL means porting the schema to
  Drizzle's `pg-core`, regenerating the migrations and exporting the data; Drizzle's `bun-sql` driver
  covers PostgreSQL from the same package.
- A migration that fails stops the service, and the previous version keeps the data. Undoing one that
  succeeded means restoring the host's nightly snapshot.
- Drizzle sets no pragma and declares no `STRICT` table, so the server turns foreign keys on for
  every connection: without them, deleting a board would leave its lists and cards behind.
- Drizzle 1.0 is close to stable, so an upgrade from 0.45 is likely within the module. Its size is not
  known.
