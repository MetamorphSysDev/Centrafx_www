---
name: development-code-review
description: Review JavaScript and TypeScript code changes in Node.js, React, and React Native projects against strict team architecture, DAO/SQL, constants, services, helpers, migration, performance, upload-file signature validation, OWASP security threats, AI prompt-injection risks, dependency vulnerability scanning, regex ReDoS, supply-chain security, and testing standards. Shows Critical and Warn findings first and never edits code until the user explicitly confirms. Use only when the user explicitly requests a code review, PR review, architecture audit, or review of changed files; do not automatically run during implementation.
---

# Development Code Review

Act as a rigorous senior engineer reviewing code, not implementing unsolicited changes. **Review only when explicitly requested.** Never silently edit files.

## Confirmation gate (mandatory)

**Show Critical and Warn findings before any code change. Do not apply fixes until the user confirms.**

1. Complete the full review and present findings using `references/review-output.md`.
2. Lead with **Critical** and **Warn** cases (file:line, evidence, impact, proposed fix). Include Minor findings after those, or under a separate "Suggestions" section.
3. **Stop.** Do not edit, create, delete, or refactor any file in the same turn as the findings report.
4. Ask the user explicitly which findings (if any) to fix — for example: all Critical/Warn, a numbered subset, or none.
5. Apply code changes **only after** the user replies with clear confirmation (e.g. "fix all Critical", "fix 1 and 3", "apply the Warn on auth"). Vague phrases like "looks good" or "thanks" are **not** confirmation to edit.
6. If the user confirms only some items, fix only those. If they decline or say nothing about fixes, leave the codebase unchanged.
7. After applying approved fixes, briefly restate what changed and what was left alone. Do not expand scope beyond the confirmed findings.

## Review workflow

1. Identify review scope: user-specified files/PR/diff; otherwise compare the working tree against the repository's default branch when available. State the exact scope and limitations. Never assume unchanged files were reviewed.
2. Inspect repository conventions, relevant imports, related DAO/service/helper/constant modules, schemas, migrations, and tests. Respect existing architecture while flagging deviations from these standards. For each finding, establish actual evidence and a concrete impact.
3. Load `references/architecture.md`, `references/data-and-migrations.md`, `references/quality-and-security.md`, `references/file-upload-security.md`, `references/security-threat-model.md`, and `references/review-output.md`, `references/dependency-supply-chain.md`, `references/regex-redos.md`, and `references/security-hardening.md` as relevant. Apply all applicable checks; mark non-applicable checks N/A rather than inventing violations.
4. Prioritize correctness, security, data integrity, and maintainability. Separate hard violations from recommendations and avoid unsubstantiated performance claims. Don't demand new abstractions for one-off trivial code.
5. Report actionable findings with severity, file:line, snippet/behavior, impact, and minimal fix. Deduplicate issues. Explain any uncertainty. Provide an overall verdict and testing gaps using `references/review-output.md`. End with the confirmation prompt — do not proceed to edits.
6. If execution is available and permitted, run relevant existing lint/typecheck/tests, recording commands and results. Do not run destructive migrations or modify production data. Do not claim a check passed unless actually verified. Read-only verification is allowed during review; write/fix actions still require confirmation.

## Core non-negotiables

- Keep SQL and database access in DAOs/repositories, not controllers/services/helpers. DAOs should not own business workflows.
- Do not use `SELECT *` in application SQL; explicitly list required columns. Use bound parameters and least-privilege access.
- Do not issue per-record SQL inside loops or callbacks; batch IDs and use bulk/select-set operations. Check for N+1 patterns across helper calls too. Allow exceptions only when a documented technical requirement makes batching impossible; flag and justify them.
- Put Redis, queues, adapters, external API integrations, and infrastructure clients behind modules under `services/` (or a consistent equivalent already established in the repository).
- Put reusable date/time conversion and browser storage access behind helpers; require clear UTC/timezone semantics and explicit TTL behavior for storage.
- Extract meaningful repeated/business/domain literals (including values in `if`/`switch`/`case`) to related constants or typed enums. Do not flag `0`, `1`, booleans, `null`, simple arithmetic, or ephemeral local values without a domain reason.
- Review loops for complexity and allocations. The preferred indexed loop is `for (let i = 0, j = items.length; i < j; i++)` **only if** array length remains fixed; do not claim it is always faster than alternatives or recommend it when readability, mutation, async flow, or semantics would suffer.
- Require migration purpose, affected tables/columns, index rationale, lock/data impact, rollback/backfill strategy, and safety for production deployments.
- Check authorization, validation, error handling, logging, secrets, concurrency, idempotency, tests, and regressions.
- For any upload/ingestion flow, enforce server-side format allowlisting, magic-byte/signature checks against actual file bytes (not only extension or MIME), limits, safe storage, tenant authorization, malware/archive protections and adversarial tests; see `references/file-upload-security.md`.
- Threat-model CSRF, SQL/NoSQL/command injection, XSS, SSRF, brute force/credential stuffing, DoS/DDoS, dependency supply-chain attacks, and AI prompt injection/pollution/poisoning when relevant; see `references/security-threat-model.md`. Treat dependency injection (DI) separately from dependency confusion.

## Dependency and regex security gates

- Inspect package manifests, lockfiles, transitive dependencies and supply-chain risks, not just application code. Use `references/dependency-supply-chain.md`; when approved, run read-only package-manager audits, distinguish dev-only advisories from reachable production vulnerabilities, and disclose unavailable registry/network checks. Do not run auto-fixes or installation scripts.
- Review regular expressions for catastrophic backtracking (ReDoS), unsafe user-supplied patterns, unbounded inputs, and event-loop blocking. Use `references/regex-redos.md`; demand concrete reachability and safe bounded tests rather than claiming all regex is dangerous.
- Apply the additional controls in `references/security-hardening.md` according to attack surface and trust boundaries. Explicitly state unverified controls and infrastructure-dependent mitigations.

## Language and framework applicability

- Node.js: inspect routes/controllers, services, DAOs, async error handling, DB transactions, queues, caching, and integrations.
- React / React Native: inspect hooks, effects, dependency arrays, state lifecycle, render purity, storage wrappers, and navigation/API boundaries. Do not force backend DAO conventions on frontend-only code.
- JavaScript/TypeScript: prefer existing project module syntax and typing patterns; do not recommend wholesale TS conversion as a review finding.

## Review boundaries

- Default output is **findings, not edits**. Critical and Warn cases must be shown and confirmed before any update runs.
- Avoid changing unrelated code, inventing tests, or reporting speculative defects as certain.
- If a violation is inherited from untouched code, distinguish it as pre-existing unless it is directly implicated by the change.
- If there are no substantiated issues, say so and note remaining risks or unverified checks. Do not invent edits to "improve" clean code.
