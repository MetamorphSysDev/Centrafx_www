# File upload security review

Review every upload entry point (HTTP multipart, presigned/direct-to-object-storage, mobile, background ingestion, archives, imports). Follow the file from client to storage and downstream processing. Cite concrete paths/lines and trust boundaries.

## Mandatory validation

1. Enforce an explicit allowlist of file formats per endpoint/business use case. Reject unsupported files by default. Do not trust `file.originalname`, extension, `Content-Type`, or client-provided MIME as proof.
2. Read a bounded prefix of actual file **bytes** and compare with known format signatures (magic numbers). Cross-check signature, extension, declared MIME, and intended parser; reject mismatches and unknown/ambiguous formats. Handle offset-based signatures, multiple valid signatures, and containers (ZIP-based DOCX/XLSX/PPTX, etc.) with format-specific structural validation. A matching signature is necessary for supported binary formats but **not sufficient** to prove safety; some formats have weak/no reliable magic numbers (e.g., plain text/CSV/SVG).
3. Reference catalog (illustrative, not an authoritative allowlist): https://gist.github.com/leommoore/f9e57ba2aa4bf197ebc5 . Prefer maintained format specifications and vetted file-type detection libraries. Do not blindly copy all signatures into an application or accept every listed format.
4. Verify file size **before and during streaming**, limit multipart parts/fields, enforce request and per-user quotas, bound in-memory buffers, and terminate oversized streams. Validate empty/truncated files and detector failure safely.
5. Use random server-generated object names; normalize and reject unsafe paths and traversal (`../`), NUL, alternate encodings, Unicode tricks, reserved names, and symlink escapes. Do not interpolate client filenames into filesystem paths or commands.
6. Keep uploads outside web-executable/public roots; use private buckets and least-privilege IAM. Serve via authorization checks or short-lived signed URLs; set `Content-Disposition: attachment`, safe `Content-Type`, and `X-Content-Type-Options: nosniff` where appropriate.
7. For risky content, run malware scanning, sandboxing or content disarm/reconstruction where appropriate; validate images with a decoder and re-encode when needed; never execute or dynamically import uploaded content. Treat SVG, HTML, PDF, Office macros and archives as active/complex content.
8. For ZIP/archive imports, guard against zip-slip, decompression bombs, recursive archives, excessive entry count/depth, compressed-to-uncompressed ratio, symlinks and traversal; inspect actual entries before extraction.
9. Authorize the upload **and** every later download/read/delete; enforce tenant/object ownership and prevent IDOR. Protect direct-to-storage flows by restricting signed upload method, key prefix, size, content policy and expiration; validate after upload before publishing/processing.
10. If a storage write succeeds but DB transaction fails (or vice versa), define cleanup/compensation. Handle duplicate filenames, race conditions, lifecycle expiration, audit logging, malware scan status and quarantine.

## JavaScript / TypeScript review example

```ts
// BAD: extension/MIME alone is attacker-controlled.
if (file.mimetype === 'image/png') await save(file.buffer);

// BETTER: illustrative only; also enforce limits, decode, scan and safe storage.
const detected = await fileTypeFromBuffer(file.buffer); // vetted file-type library
if (!detected || detected.mime !== 'image/png') throw new UnsupportedMediaTypeError();
```

When using `fileTypeFromBuffer`, note that buffering entire files can be unsafe; prefer bounded reads/streaming and detector-specific constraints. A PNG magic-byte match does not prove the file is a valid, harmless PNG. Ensure detection works for all explicitly allowed formats.

## Review tests

- Correct signature / incorrect extension or MIME; correct extension/MIME / incorrect bytes; unknown signature; truncated signature; polyglot content; forged `Content-Type`.
- Oversized/chunked payload, many multipart parts, empty upload, aborted stream, high concurrency.
- Path traversal, encoded filenames, duplicate names, tenant cross-access, expired signed URLs, malware quarantine.
- ZIP bomb, zip-slip, nested archives, parser failure, scanner outage and cleanup on partial failure.

Report a **Critical** issue only when the actual exposure/impact warrants it; otherwise Warn or Minor based on exploitability. Do not claim magic-number checks alone eliminate malware or spoofing.
