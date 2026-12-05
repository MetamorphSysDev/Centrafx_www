# Security threat model and review checklist (JS/TS)

Apply checks according to reachable attack surfaces and real trust boundaries. Distinguish confirmed vulnerability, plausible risk requiring verification, and not applicable. Security severity depends on exploitability, impact, exposure and compensating controls. Consult OWASP Top 10, API Security Top 10, ASVS, and relevant framework guidance when details are unclear.

## Identity, sessions, abuse

- Authentication: credential stuffing/brute force, password spraying, user enumeration, reset-token and OTP guessing, replay, account recovery bypass, weak session invalidation; apply per-account and per-IP/device throttling, exponential backoff, monitoring, and safe lockout policy. Do not use IP-only controls as the sole protection.
- Authorization: missing object-level, function-level and tenant-level checks (IDOR/BOLA), mass assignment, privilege escalation, horizontal/vertical access, insecure defaults. Re-check authorization server-side on every sensitive request and background task.
- Session/cookies: Secure, HttpOnly, SameSite, token rotation/revocation, CSRF on cookie-authenticated state changes, session fixation, OAuth/OIDC state/nonce/PKCE and redirect URI validation.
- CSRF: review unsafe methods and credentialed browser requests. Use robust anti-CSRF tokens or validated Origin/Referer as appropriate, SameSite cookies as defense-in-depth; avoid state-changing GET and permissive CORS with credentials. Bearer-only non-cookie APIs may have a different CSRF threat model.
- DoS/DDoS: application-level limits, request body/timeouts, pagination, complexity and concurrency bounds, rate limits/quotas, circuit breakers, queue backpressure, caching, and infrastructure CDN/WAF/DDoS protections. Code review cannot certify infrastructure-scale DDoS protection.

## Injection, data and browser security

- SQL injection: parameterized values, allowlisted dynamic identifiers/sort keys, no unsafe string interpolation, review ORM raw queries. Check query tenant scoping, DB privileges and transactions.
- NoSQL/ORM injection: disallow untrusted operators, unsafe JSON query objects, dynamic filters and mass assignment.
- OS command injection: avoid shell execution, use argument arrays with shell disabled, never construct shell commands from input.
- Template injection, prototype pollution (`__proto__`, `constructor`, `prototype`), path traversal, unsafe deserialization, regex denial of service (ReDoS), XXE, SSRF and open redirects.
- XSS: safe React rendering, `dangerouslySetInnerHTML`, unsafe URL schemes, Markdown/HTML renderers, CSP, encoding by context, sanitized rich text. Validate and sanitize uploaded SVG/HTML appropriately.
- Data exposure: PII and secrets in logs, traces, errors, analytics, caches, frontend bundles and LLM prompts; enforce retention, encryption and access controls.
- Transport and headers: TLS, HSTS where relevant, security headers, CORS origins/methods/credentials, clickjacking protection, MIME sniffing and cache-control for sensitive responses.

## Dependencies and supply chain

- Inspect lockfile changes, outdated/vulnerable packages, untrusted transitive dependencies, typosquatting, postinstall scripts, dependency confusion, insecure registries and compromised build pipelines.
- Pin/reproduce dependency resolution, verify provenance where feasible, use automated vulnerability scanning and secret scanning. Do not label every old version vulnerable without evidence.
- **Dependency injection (DI)** is usually a software design pattern, not itself an attack. Review untrusted DI container registrations, runtime plugin loading, dynamic module paths, or user-controlled provider selection for code execution / privilege escalation. If the user means **dependency confusion**, audit package naming and registry resolution separately.

## AI / LLM-specific threats

- Prompt injection: treat retrieved documents, web pages, uploaded files, tool responses, chat history and user content as untrusted data. Never let those sources override system/developer policies, authorize tools, reveal secrets or change permissions.
- Prompt pollution / context contamination: inspect untrusted content inserted into long-lived context, memory, RAG retrieval, summaries, embeddings and tool outputs. Separate instructions from data; isolate tenants and document provenance; prevent cross-user context leaks.
- Prompt poisoning / data poisoning: review tampered RAG documents, embeddings, fine-tuning/training data, memory stores, search indexes and evaluation fixtures. Require trusted ingestion, ACLs, provenance, versioning, integrity checks and revocation workflows.
- Tool/output injection and agentic risk: enforce allowlisted tools, typed schemas, server-side authorization and least privilege; require explicit approval for sensitive actions; do not trust model-generated SQL, code, URLs, commands or file paths without independent validation.
- Exfiltration: prevent secrets, credentials and private documents from being sent to external model endpoints or attacker-controlled URLs; validate egress destinations and outbound tool parameters.
- Cost/resource abuse: token/context budgets, request quotas, timeouts, max tool iterations, bounded retrieval and output; watch for denial-of-wallet attacks.
- Evaluate attacks with adversarial test cases and verify actual controls; disclaim that a single prompt instruction or delimiter does not reliably stop prompt injection.

## APIs, integrations and reliability

- Validate schemas, content types and response payloads; bound pagination, nested input depth and GraphQL query complexity; protect webhook signatures, timestamps, replay windows and idempotency.
- SSRF: guard external URL fetchers with scheme/host allowlists, DNS/IP and redirect checks; block metadata and private network endpoints; re-check redirects and DNS rebinding concerns.
- Redis/queues: prevent unsafe deserialization, cross-tenant key collisions, unbounded queues, poison messages, replay, excessive retries, and sensitive payload leakage.
- Errors/logs: no stack traces or secrets to clients; safe structured logging with correlation IDs; security event auditing without leaking OTPs/tokens.

## Evidence and tests

For each potential issue: identify entry point -> attacker control -> trust boundary -> sensitive operation -> existing defense -> concrete exploit consequence. Cite file/line and recommend a minimal, testable fix. Include negative tests (cross-tenant access, forged tokens, malicious payloads, repeated requests, injection strings) and do not run destructive exploitation against live systems.
