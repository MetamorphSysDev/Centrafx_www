---
name: pg-sql
description: >-
  Use only the project PostgreSQL column types and SQL statements from
  docs-review/sql/standards.md, then run the pattern checker on any SQL you
  create. Use when creating a table, altering a column, writing a query,
  adding an index, editing a .sql file or a data-access module, or writing a
  migration.
---

# PostgreSQL SQL

`docs-review/sql/standards.md` is the list of column types and the SQL you may write. Use those two tables. Do not invent a type.

## Run the checker

From the repo root, on the file you changed:

```bash
.cursor/hooks/lib/check-patterns.sh --file path/to/file.js
```

Or on the statement alone:

```bash
printf '%s\n' "$sql" | .cursor/hooks/lib/check-patterns.sh --snippet ddl.sql
```

Do not finish while the checker reports `ERROR`. A `WARN` stays only with a one-line reason (for example a `bigint` column that stores an existing parent id).

The post-edit hook runs the same checker. Findings that come back are the same list.

## Types

| Write this | For |
| --- | --- |
| `INT GENERATED ALWAYS AS IDENTITY` | Primary key |
| `BIGINT GENERATED ALWAYS AS IDENTITY` | Primary key only past 2,147,483,647 rows. Say why |
| `INT NOT NULL` or `BIGINT NOT NULL` | A parent id. Match the parent. Say why if `bigint` |
| `TEXT` | Every string, including one with a maximum. Enforce the length in the application, not with `varchar(n)` or a database `CHECK` |
| `BOOLEAN NOT NULL` | A flag |
| `TIMESTAMP NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')` | A clock time |
| `DATE` | A calendar day |
| `JSONB` | A document |
| `NUMERIC` | Money or an exact decimal |
| `UUID` | Prefer v7 when the project can generate it |
| an `ENUM` type | A small closed set of labels. 4 bytes. See `docs-review/sql/standards.md` |

## SQL

- Compare and assign with `(now() AT TIME ZONE 'UTC')`, never bare `now()` or `CURRENT_TIMESTAMP`
- `$n` and `= ANY($1::type[])`. No interpolated values. No `SELECT *`
- Avoid `BEGIN`, `COMMIT`, and `ROLLBACK` unless one statement or an upsert cannot do the job. Say why
- Avoid `REFERENCES`. Store the id
- `COMMENT ON TABLE` and `COMMENT ON INDEX`, one sentence each. Do not comment every column
- On a big table, order columns 8-byte then 4-byte then 1-byte, and keep the column count and the join count down. See `docs-review/sql/standards.md`
- Do not wrap a column in a function in `WHERE`. It does not match a plain index. Prefer a `JOIN` to a subquery in `FROM`. `EXISTS` stays when you only need a match
- A large table that is always read by a time range uses `PARTITION BY RANGE`. Confirm with the team before applying. See `docs-review/sql/standards.md`
- Where schema scripts live is project-specific (migrations folder, share drive, ops ticket). Ask if unclear. Designing a new table is the `pg-sql-helper` skill
