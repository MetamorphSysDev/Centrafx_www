# Required review output

Use this structure, concise for small diffs and detailed for large ones:

## Scope
- Reviewed: exact files/commit/diff and relevant dependencies.
- Not reviewed / assumptions: ...

## Findings (highest severity first)

Present **Critical** and **Warn** findings first and in full before Minor suggestions. Number every finding so the user can approve by number.

For each finding:
- **[Critical | Warn | Minor] Short title** — `path/to/file.ts:line`
- **Evidence:** actual observed code/behavior (minimal snippet if helpful).
- **Impact:** why this matters and under what conditions.
- **Fix:** minimal specific remediation, with optional illustrative snippet (proposal only — do not apply yet).
- **Category:** Architecture / Constants / DAO-SQL / Migrations / Performance / Security / Reliability / Tests.

Severity:
- Critical: exploitable security flaw, probable data loss/corruption, unsafe production migration, severe outage risk.
- Warn: substantial architectural breach, N+1 SQL, incorrect behavior, material performance/reliability issue, important missing authorization. (Formerly labeled Major.)
- Minor: consistency, naming, small maintainability or measurable low-risk inefficiency.

## Checklist
Mark each relevant category Pass / Fail / Not verified / N/A. Categories: architecture, constants, services, helpers, DAO/SQL, migrations, loops/performance, file uploads, security threat model (auth/CSRF/injection/abuse/supply chain/AI), reliability, tests.

## Verification
List commands actually run, their outcomes, and tests not run. Never imply tests were run when not executed. Prefer read-only checks during the review turn.

## Verdict
`Changes requested` if Critical/Warn findings; `Approved with suggestions` for Minor-only findings; `No blocking findings` when none were substantiated. This is a review opinion, not proof of correctness.

## Confirmation required before fixes

End every review that has remediations with an explicit ask, for example:

> Critical/Warn findings above are proposals only. Reply with which to apply (e.g. `fix all Critical and Warn`, `fix 1 and 3`, or `do not change code`).

Hard rules:
- Do **not** generate, patch, or edit application code in the same turn as the findings report.
- Do **not** apply fixes until the user confirms specific findings or an explicit fix set.
- Do **not** treat acknowledgment ("ok", "thanks", "looks good") as permission to edit.
- After confirmation, apply only the approved items; leave declined findings untouched.

Avoid repeating the same root cause as many separate findings; group related occurrences and cite representative locations.
