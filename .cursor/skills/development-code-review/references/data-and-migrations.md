# SQL, DAOs, transactions, migrations

## SQL review

- All application SQL belongs in DAO/repository modules; query builders/ORM persistence calls follow the same boundary.
- Reject `SELECT *` and `table.*` in application queries; specify columns, qualify ambiguous names, and select only what is used.
- Bind values using prepared/parameterized statements; identifiers must be chosen from trusted allowlists, not interpolated input.
- No database calls inside `for`, `for...of`, `.map`, `.forEach`, `.reduce`, recursion, or hidden service calls per item. Collect keys once; use `WHERE id = ANY($1)` or equivalent and bulk `INSERT`, `UPDATE`, `DELETE`, upsert, or set-based SQL. For large batches, chunk at documented driver/DB limits.
- Look for N+1 queries across service/DAO boundaries and ORM lazy-loading.
- Use transactions when operations must be atomic; review isolation, locking, retry semantics, uniqueness constraints, and deadlock risks.
- Validate index suggestions against actual WHERE/JOIN/ORDER BY patterns; consider selectivity, write overhead, and query plans.
- Avoid unbounded reads, offset-heavy pagination where unsuitable, unsafe dynamic ordering, and missing cancellation/timeouts.

## Example

```js
// BAD: N round-trips
for (const user of users) await userDao.updateUser(user);

// GOOD: one service call, with a truly set-based SQL implementation in the DAO
await userDao.bulkUpdateUsers(users);
```

```sql
-- BAD
SELECT * FROM users WHERE project_id = $1;
-- GOOD
SELECT id, email, status FROM users WHERE project_id = $1;
```

## Migration review checklist

Each migration should document:
1. Purpose/ticket and schema objects affected (tables, columns, constraints, indexes).
2. Data type/default/nullability changes and compatibility with old/new application versions.
3. Index purpose and expected read/write impact; use online/concurrent methods where supported and needed.
4. Lock duration, large-table rewrite/backfill strategy, batching, downtime risk, and rollback/roll-forward plan.
5. Whether reversible without data loss; if not, explicitly warn and require backup/restore or staged rollout.
6. Safe ordering of expand → backfill → deploy → contract for breaking changes.

Example:
```sql
-- Purpose: accelerate user lookup by email.
-- Table: users; Index: idx_users_email.
-- Impact: index creation may lock writes depending on database and method.
-- Rollback: DROP INDEX IF EXISTS idx_users_email;
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
```

PostgreSQL-specific: `CREATE INDEX CONCURRENTLY` cannot run inside a transaction block; check migration framework behavior. Adding an enum label may be difficult to reverse; do not promise a simple down migration. Avoid destructive rollback that drops user data.
