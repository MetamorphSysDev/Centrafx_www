# Architecture and maintainability checklist

## Suggested project layout

```text
src/
  routes/ controllers/ services/ daos/ constants/ helpers/
  middlewares/ validators/ migrations/ config/ tests/
services/
  redis/ queues/ adapters/ integrations/ storage/ notifications/
```

Follow existing consistent equivalents (e.g. `repositories/` for `daos/`). Flag genuinely misplaced responsibilities rather than directory spelling alone.

## Boundaries

- Routes: endpoint wiring and middleware registration.
- Controllers: parse validated request context, call application services, map responses; no SQL or provider SDK calls.
- Services: business orchestration and integrations; external Redis/queue/API/adapter clients live behind dedicated service modules; service code may call DAOs.
- DAOs: SQL statements, query parameterization, row mapping, and persistence primitives only; no HTTP responses or business decisions. Avoid building dynamic identifiers from user input.
- Constants: domain-specific statuses, roles, event names, error codes, Redis key prefixes, queue names, limits, timeout policy; group by domain and use TypeScript enums or `as const` when suitable.
- Helpers: reusable pure functions for dates, parsing, formatting; browser storage access wrapped with get/set/remove/clear/setWithExpiry/getWithExpiry as needed. TTL wrapper must store expiry metadata, expire on read, and handle malformed JSON and unavailable storage. Do not store secrets in localStorage.
- Validators: schemas and validation rules for untrusted inputs.
- Config: environment-derived settings with validation at startup; secrets never committed or logged.

## Examples

Bad: `if (user.status === 'ACTIVE')` in controller. Good: `if (user.status === USER_STATUS.ACTIVE)` importing domain constants.

Bad: direct `redis.set()` scattered across controllers. Good: `sessionCacheService.setSession()` with centralized serialization, key format, and TTL.

Bad: duplicated `new Date(value).toISOString()` scattered across services when timezone handling matters. Good: `dateHelper.toUTCISOString(value)` with documented input and invalid-date behavior.

## Additional checks

- Prefer cohesive, descriptive names and functions with one clear responsibility.
- Flag duplicate domain logic and utilities before suggesting a new helper.
- Check dependency direction; avoid circular imports, business logic in middleware, and overgrown controllers.
- Avoid unnecessary abstractions and generic utility dumping grounds.
- In React, hooks must follow Rules of Hooks; effects must handle cleanup and dependencies; no side effects in render.
