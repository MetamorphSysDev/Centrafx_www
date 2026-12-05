# Node.js dependency and supply-chain review

Review `package.json`, the actual package-manager lockfile, workspace manifests, CI, Dockerfiles, and relevant dependency usage. Do NOT recursively audit or modify `node_modules` source; use the resolved dependency graph and advisories. If `node_modules` exists, check consistency with the lockfile and unexpected/untracked installed packages.

## Required checks
1. Identify npm, pnpm, or Yarn from lockfile/packageManager; flag missing, conflicting, or uncommitted lockfiles, non-reproducible CI installs, and unpinned CI actions. Prefer `npm ci`, `pnpm install --frozen-lockfile`, or `yarn install --immutable` as appropriate.
2. If explicitly permitted and registry/network is available, run the matching read-only audit (`npm audit --json`, `pnpm audit --json`, or `yarn npm audit --json` for modern Yarn). `npm audit --omit=dev` can supplement, NOT replace, full audit. Do not assume every audit covers peer dependencies or non-registry artifacts. Report command, date, registry, errors, and scope. Never claim an audit passed when it was skipped or offline.
3. For each finding record exact package/version, direct or transitive path, advisory ID/URL, fixed version, production reachability, severity, and remediation. Distinguish an exploitable path from an advisory merely present in a dev tool. Do not suppress without written risk acceptance and expiration.
4. Review typosquatting, dependency confusion/private package scope registry routing, unexpected package name changes, lifecycle `preinstall`/`postinstall` scripts, git/URL/tarball dependencies, untrusted maintainers, unmaintained packages, and suspicious dependency additions. Do not automatically declare a package malicious solely for using an install script.
5. Review dependency pinning/overrides, provenance/integrity, scoped registry configuration, minimal install privileges, CI secret exposure, and lockfile integrity. Require secret-free `.npmrc` and short-lived scoped CI tokens where feasible.
6. Flag obsolete/unmaintained Node versions and unsupported framework/package versions using verifiable release data; avoid guessing EOL dates.
7. Do not run `npm audit fix`, `npm install`, update lockfiles, delete node_modules, or run dependency scripts without explicit approval. Recommend tested minimal upgrades; mention breaking changes and rollback.
8. Consider SBOM generation, scheduled dependency alerts, and automated PRs with test gates as defense in depth; a clean advisory scan does not establish supply-chain safety.

## Useful read-only commands (only if permitted)
```bash
npm ls --all
npm audit --json
npm audit --omit=dev --json
npm explain <package>
```

## Sources
- npm official audit docs: https://docs.npmjs.com/auditing-package-dependencies-for-security-vulnerabilities/
- OWASP Node.js Security: https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html
- OWASP Dependency Management: https://cheatsheetseries.owasp.org/cheatsheets/Vulnerable_Dependency_Management_Cheat_Sheet.html
