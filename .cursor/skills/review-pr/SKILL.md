---
name: review-pr
description: >-
  Review a pull request or local branch against the project's coding and SQL
  standards (no SELECT *, parameterized queries, no SERIAL ids, no variadic
  columns, avoid DISTINCT and queries in loops, parseInt radix, equality in
  context, event-loop yielding, bounded loops). Use when asked to review a PR,
  review a branch, run the code review, or check changes before opening a PR.
disable-model-invocation: true
---

# Review PR

Produce a findings table for a PR or branch diff: an automated pattern pass plus a manual pass for the rules that regexes cannot catch.

Read `docs-review/AGENTS.md` and `docs-review/sql/standards.md` first. Adapt folder names and stack details to whatever this repo actually uses (discover from the repo layout; do not assume a fixed framework).

## Steps

1. Identify the target:
   - PR number given (e.g. `#3208`) → `scripts/review-diff.sh 3208` (needs `gh auth login`; if it reports not authenticated, tell the user and fall back to the branch diff).
   - No PR number → `scripts/review-diff.sh` (diff of the current branch vs the default remote base: `origin/main` or `origin/master`).
   - Explicit base → `scripts/review-diff.sh <ref>`.
2. Run the script from the repo root and keep its markdown table verbatim as the **Automated findings** section.
3. Read the same diff (`gh pr diff <n>` or `git diff origin/main...HEAD` / `origin/master...HEAD`) and do the **manual pass** below on added lines only. Add each finding as a row in a second table with the same columns.
4. Present both tables, then a one-line verdict: `Blocking: <n> ERROR` or `No blocking findings`.
5. Only if the user explicitly asks to post the review: write the tables to a temp file and run `gh pr comment <n> --body-file <file>`. Never post without being asked.

## Manual pass (not detectable by regex)

| Check | What to look for | Fix to suggest |
|---|---|---|
| Event loop | Loops that can exceed ~1000 iterations without a yield every 100 iterations (Node / async servers) | `if (i % 100 === 0) await new Promise(r => process.nextTick(r));` |
| DISTINCT | Any `DISTINCT` / `DISTINCT ON` the script flagged: propose the concrete 2-query or `EXISTS` rewrite | Split into parent query + `WHERE id = ANY($1)` child query |
| Variadic columns | INSERT/UPDATE whose column list or SET clause is derived from object keys, even if the script did not flag it | Hardcode columns, map values explicitly |
| Query in loop | Confirm each "SQL query inside a loop" warning: is the loop bounded by a small constant? If not, it is a real N+1 | Collect ids, one query with `ANY($1)` |
| Dynamic SQL | Template-literal SQL the script marked WARN: verify only whitelisted identifiers are interpolated | Anything user-controlled becomes a `$n` param |
| Equality | `==` / `!=` on added lines. Read it in context. Duck typing is allowed when that is the point, including `== null` for null and undefined | Use `===` when both sides have a known type and a coercion would hide a bug. Leave intentional duck typing |
| DDL | Any `CREATE TABLE` / `ALTER TABLE ... ADD COLUMN` in the diff: ids are `INT` or `BIGINT` `GENERATED ALWAYS AS IDENTITY`, never `SERIAL` or `BIGSERIAL`. `BIGINT` only when the table needs a 64-bit key; otherwise `INT`. `BY DEFAULT` only when explicit ids must be inserted. Types match `docs-review/sql/standards.md` | Use an identity column of the width the table needs |
| Dedup | `pluck`-style helpers or `filter((v, i, a) => a.indexOf(v) === i)` dedup | `[...new Set(rows.map(r => r.id))]` |
| Bounded loops | Every `while` / retry / pagination loop must provably end: the condition variable is reassigned on every path, cursors/offsets always advance, polling has a max-attempt or timeout guard | Add `attempts > MAX` / `if (!cursor) break;`, fix the counter direction |
| Large tables | Queries on known huge or partitioned tables without a selective predicate (date range, tenant, partition key) | Add a bound the planner can use |
| Error responses | New error paths: consistent status codes, safe client messages, fallible external calls wrapped with decided failure behaviour | See `docs-review/AGENTS.md` → Errors and responses |
| Transactions | `BEGIN`, `COMMIT`, `ROLLBACK`, `START TRANSACTION` | Avoid unless one statement or an upsert cannot do the job. Say why |
| SQL standards | A new table, column, index, or timestamp expression. Read `docs-review/sql/standards.md`. The checker flags `SERIAL`, `timestamptz`, a timestamp default of `now()` or `CURRENT_TIMESTAMP`, and `varchar(n)` or `char(n)`. Justify a WARN for `bigint`, a foreign key, a bare `now()` in a query, or a missing comment | Fix every ERROR. A WARN stays only with a one-line reason |
| Style | Named pure functions, braces, magic numbers, config vs constant — follow `docs-review/AGENTS.md` and this repo's existing style | Match the codebase |
| Config or constant | New numeric/string constant: would product/support/ops change it without a deploy, does it differ per environment, or is it visible to users? Any yes → config. Internal loop/chunk/yield sizes and protocol codes stay as named constants in the file | Move to config, or name the constant and comment why |
| Parse once | Same blob parsed per iteration, two loops over one array, large parsed objects never released | Single pass, `Map` lookups, release when done |
| PR focus | Whitespace/format churn, restyled working code, rewrites the ticket did not ask for, unrelated agent edits | Ask for a revert or a separate PR |
| Helper placement | New helpers defined inside a route/handler/DAO when a shared module exists; near-duplicate blocks that should extend an existing helper | Reuse / extend; put shared helpers in the project's shared lib folder |
| Layer | SQL outside the data layer, business logic in transport handlers, shared primitives mixed into a one-feature module | Follow this repo's layering (see `docs-review/AGENTS.md`) |
| Magic numbers | A bare number or inline limit in new code, other than an HTTP status, a SQLSTATE, a `0`/`1` index, or a value already read from config | Name it |
| Shared cache | A module-level `Map` / `Set` / object holding a value the *next* request should see, in a multi-process deploy | Put shared state in the project's shared cache (Redis, memcached, etc.) |
| Ticket | No issue/ticket id when the project requires one, or the diff does something the ticket does not describe | Ask for the ticket. Flag the discrepancy |

## Output format

```markdown
## Automated findings
<table from scripts/review-diff.sh>

## Manual review
| Severity | File:Line | Issue | Fix |
|---|---|---|---|
| WARN | `daos/foo.js:120` | Loop over a large set without yielding | Yield every 100 iterations with process.nextTick |

**Verdict:** Blocking: 2 ERROR
```

Severity: `ERROR` = must fix before merge (SELECT *, injection, SERIAL column type, timestamptz, a timestamp default of bare now() or CURRENT_TIMESTAMP, varchar(n) or char(n), parseInt radix, and other ERROR-level checker hits). `WARN` = fix or justify in the PR. Severities are tunable per repo in `.cursor/hooks/lib/config.sh`.

## Standards reference

- Coding rules: `docs-review/AGENTS.md`
- Column and table rules: `docs-review/sql/standards.md`
- Regexes: `.cursor/hooks/lib/check-patterns.sh` (shared with post-edit and pre-commit hooks)
- Severities: `.cursor/hooks/lib/config.sh`
