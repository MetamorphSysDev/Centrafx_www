# Regex, parsing, and event-loop denial of service

Inspect regex literals, `new RegExp`, user-configurable patterns, validation utilities, routers, search/filter features, template parsing, and regexes in reachable dependencies. Review whether untrusted input can trigger pathological runtime.

## Mandatory checks
- Flag nested/overlapping quantifiers such as `/(a+)+$/` and ambiguous alternation such as `/^(a|aa)*$/` when attacker-controlled near-matching input can cause catastrophic backtracking. Not every repeated group is exploitable; require a concrete input path and reasoning.
- Limit input length BEFORE regex evaluation; cap arrays, object depth, payload sizes, and number of regex evaluations. Length caps alone are defense in depth, not a substitute for safe patterns.
- Prefer simpler linear-time regex, deterministic parsers, or maintained format validators; consider RE2-compatible engines when appropriate, noting semantic incompatibilities with JS regex.
- Reject or strictly constrain user-provided regex; do not directly compile untrusted patterns without an explicit threat model, isolation and execution limits. Escaping user text before interpolating into regex prevents unintended regex syntax but does not guarantee a safe surrounding pattern.
- Flag repeated regex construction in hot loops, global/sticky `lastIndex` state bugs, `g`/`y` reuse, insufficient anchors, and Unicode/case-insensitive normalization bypasses where security relevant.
- Review synchronous CPU-heavy JSON parsing, compression/decompression, cryptography, image transforms, regex matching, and event-loop blocking. Require time/resource budgets, worker isolation, bounded concurrency, and streaming where appropriate.
- Recommend safe adversarial tests with capped input sizes and time budgets; never run unbounded catastrophic patterns against production or shared environments.

## Example
```js
// Unsafe for attacker-controlled near-matches:
const unsafe = /^(a+)+$/;
// Safer for this specific language:
const safer = /^a+$/;
```

## Sources
- OWASP JS/TS security: https://cheatsheetseries.owasp.org/cheatsheets/JavaScript_and_TypeScript_Security_Cheat_Sheet.html
- OWASP Node.js security: https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html
- OWASP Input Validation: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
