# Broader security review: trust boundaries and secure defaults

Apply risk-based checks only where relevant; never claim complete security or protection from distributed attacks based on application code alone.

- Authentication/session: password hashing (Argon2id or suitable modern scheme), secure cookie flags, token rotation/revocation, MFA/OTP expiry and replay prevention, enumeration-safe errors, bounded recovery attempts, safe account lockout behavior, shared-store rate limits across replicas, reverse-proxy IP trust.
- Authorization: deny-by-default per-object/per-tenant checks in backend, IDOR/BOLA, role changes, mass assignment, admin-only actions, webhook authorization, cache key tenant isolation.
- Browser/API: CSRF defenses for cookie-authenticated state changes, XSS context-aware encoding, CSP where feasible, CORS allowlists, request/body size and nesting limits, safe redirect/URL validation, SSRF blocking including redirects/DNS rebinding, secure headers.
- Injection: parameterized SQL and NoSQL query shape controls, shell command arguments (avoid shell), template/HTML injection, prototype pollution and unsafe object merging, unsafe deserialization, path traversal, archive extraction safety.
- Uploads: see file-upload-security.md; signature checks are necessary but insufficient. Validate actual format with a maintained parser where appropriate, quarantine/scan, isolate processors, prevent zip bombs, randomize names, prevent execution, authorize access.
- AI: treat retrieved documents, tool outputs, websites, logs and user content as untrusted data; separate instructions from data; enforce tool authorization and least privilege in code, prevent prompt injection and exfiltration, bound RAG retrieval and sanitize logs. Prompt defenses cannot rely only on a system prompt.
- Infrastructure: TLS, secrets rotation, no tokens in logs, key management, secure CI/CD, environment segregation, resource budgets, queue backpressure, request timeouts, WAF/CDN/network-level DDoS protections (app rate limiting alone is insufficient).
- Observability: security event logging with redaction, tamper resistance, correlation IDs, alerts, incident-response readiness.
- Testing: negative/abuse cases for every trust boundary; do not run active attack traffic against production without authorization.

Sources:
- https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
