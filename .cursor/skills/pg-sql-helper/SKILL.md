---
name: pg-sql-helper
description: >-
  Design a new PostgreSQL table by interviewing the user, then write the SQL
  and run the pattern checker. Use when the user invokes pg-sql-helper, asks
  to design a new table, or asks where to put a SQL script.
disable-model-invocation: true
---

# Design a table

Interview first. Do not write SQL or a file until the answers are in. Use only the types and statements in `docs-review/sql/standards.md`.

Ask, then wait. Do not bundle later questions into the first message.

## 1. What it is

Ask for:

- One or two sentences on what a row is
- Which database / schema this runs against (if the project has more than one)
- Where schema scripts live in *this* project (migrations folder, SQL share, ops path). If unknown, ask before writing a file
- A ticket or issue id if the project requires one. If required and missing, stop and ask

## 2. Size

Ask how many rows it has now, and how many it will have in a few years.

- Under about 2.1 billion, and it will stay there: primary key is `INT GENERATED ALWAYS AS IDENTITY`
- It will pass 2,147,483,647 rows: primary key is `BIGINT GENERATED ALWAYS AS IDENTITY`. The user must say why, and that reason goes in the table comment
- A column that stores an existing id uses that parent's type. Ask which parent, and whether that key is `int` or `bigint`

If the table will be large, also ask how it will be queried (which columns, which joins). Column order is then 8-byte, then 4-byte, then 2-byte, then 1-byte, then `text` and `jsonb`. An enum is 4 bytes. Keep the column count and the join count down. The reasons are in `docs-review/sql/standards.md`.

If it will be large and is always read by a time range, ask whether it should be partitioned on that timestamp. If yes, the draft is `PARTITION BY RANGE`, monthly unless they say otherwise. Tell them a partitioned table usually needs infrastructure approval before the script is applied, and that each partition has to exist before that range receives rows or the insert fails. Note the partition key, the range, and who creates the next partitions.

## 3. Columns

For each column ask what it holds and whether it can be null. You choose the name from that, in step 4. Map it onto the type list. Do not offer `varchar`, `serial`, `timestamptz`, `json`, or float.

- A string is `TEXT`. A maximum is enforced in the application, not with a `CHECK`
- A small closed set of labels is an enum. Ask for the labels. They become the `ENUM` list. The type name comes from the column name. Do not use an enum if they expect to remove labels
- A flag is `BOOLEAN NOT NULL`
- A clock time is `TIMESTAMP NOT NULL`. `created_at` and `updated_at` default to `(now() AT TIME ZONE 'UTC')`
- A calendar day with no time is `DATE`
- A document is `JSONB`
- Money or an exact decimal is `NUMERIC`
- A uuid is `UUID` (prefer v7 when the project can generate it)

Ask which lookups the table needs. Avoid `REFERENCES`. Store the id. Avoid `BEGIN` / `COMMIT` unless one statement or an upsert cannot do the job.

## 4. Names and comments come from the answers

Do not invent a name or a comment the user did not give you the words for.

| What they said | Where it goes |
| --- | --- |
| What a row is | Table name, in snake_case. `COMMENT ON TABLE`, in their words. The header comment. The object part of the filename |
| What a column means | Column name, in snake_case, from that meaning. `project_id` if they said a project, not `parent_id` |
| A column fact the name does not say (a unit, a code, what null means) | `COMMENT ON COLUMN`, one sentence, their words. Skip a comment that only repeats the name |
| How a lookup is used | Index name, and `COMMENT ON INDEX` saying that use |
| Why it needs `bigint` | That reason, in the table comment |

If two answers would produce the same name, ask which they meant. Read every name and comment back against their answers before showing the draft.

## 5. Draft

Show the `CREATE TABLE`, the comments, and the indexes. Run:

```bash
printf '%s\n' "$sql" | .cursor/hooks/lib/check-patterns.sh --snippet ddl.sql
```

Fix every `ERROR`. A `WARN` stays only with a one-line reason you can say back to the user. Show the draft and wait for a yes before writing a file.

## 6. Label and write

Build the path from this project's convention (from step 1). Suggested filename shape when the project has no stronger rule:

```text
<migrations-or-sql-root>/<feature>/
  NN-CREATE-<table>.sql
```

- `<feature>` is snake_case, from the name they used for the feature
- The filename is `NN-VERB-<table>.sql`. `CREATE` for this table. Two digits, starting at `01`
- `ALTER`, `FIX`, `BAK`, `INFO`, `DROPS` as needed
- An ER note (`er-diagram.md`) when there is more than one table

Ask to confirm the full path, then create the folders and write the file. The header comment is their description of a row, not a rewrite.

Do not copy an older script's types. The types come from `docs-review/sql/standards.md`.

## 7. Ticket / handoff

After the file is written, if the project uses tickets, confirm the description includes:

- The SQL path
- Who applies it, and on which database
- For partitioned tables: approval note, partition key, range, and who creates the next partitions

Add only what is missing. Tell the user the path you wrote and what you changed on the ticket (if anything).
