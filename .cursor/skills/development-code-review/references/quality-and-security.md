# Performance, security, correctness, and tests

## Loops and performance

Preferred fixed-length indexed loop:
```js
for (let i = 0, j = items.length; i < j; i++) {
  handle(items[i]);
}
```

Use only when array length is not intentionally changed. Modern JS engines often optimize ordinary loops; never claim benchmark-free speedups. Favor semantic correctness and profiling over micro-optimizations. Inspect accidental O(n²) lookups, repeated `.find()` inside loops, repeated regex/formatter construction, needless copying, large synchronous work on event loops, and unbounded concurrency. `Promise.all` is not always appropriate; review backpressure and rate limits.

## Security

For complete coverage, load `security-threat-model.md` and, when file uploads/imports exist, `file-upload-security.md` (both linked directly from SKILL.md).

- Validate untrusted request input, normalize safely, and check authentication **and authorization** for every sensitive operation.
- Prevent SQL injection with bound parameters; guard dynamic table/column names with allowlists.
- Prevent XSS and unsafe HTML injection; protect SSRF-prone outbound requests; constrain upload types/sizes/paths.
- Do not commit, return, cache insecurely, or log passwords, tokens, OTPs, API keys, or personal data.
- Review secret management, cookie flags, CORS, CSRF (when relevant), session expiry, and rate limits.
- Review cache keys and tenant isolation to prevent cross-tenant data exposure.

## Reliability

- Errors should propagate or be handled intentionally; no swallowed exceptions or empty catches.
- Consistent typed/domain errors and HTTP status mapping; avoid exposing internal stack traces to clients.
- Structured logs with correlation IDs and safe redaction; log actionable context without secrets.
- Transactions and idempotency for payments, webhooks, job retries, and state changes.
- Queue consumers: retry policy, dead-letter handling, duplicate delivery, visibility timeouts, idempotency.
- Redis: explicit TTL, serialization, key namespaces, failure modes, and stampede risks.
- External APIs: timeouts, bounded retries with backoff/jitter, circuit breaking where warranted.
- Date/time: explicit timezone, DST, invalid input, and consistent UTC persistence.
- Storage wrappers: expiry semantics and errors; browser localStorage is synchronous and lacks native TTL.

## Tests

- Test new and changed branches, edge cases, failure paths, and permissions.
- Verify bulk queries for empty/duplicate IDs, large batches, transaction rollback, and tenant scope.
- Migration tests: up/down or safe roll-forward, index existence, backfill on representative data.
- Services: mock provider boundaries and test retries/failures; use integration tests for DB behavior.
- React: test hooks/effects, cleanup, async state, storage behavior, and relevant UI states.
- Report missing tests as risks, not proof of a bug. Record actual test/lint/typecheck execution and results.
