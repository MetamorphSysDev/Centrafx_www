// Checks that every English UI key has an Arabic translation with the same {placeholders}.
// Usage: node scripts/check-i18n.mjs   (exit 1 on problems)
import { UI_COPY } from '../src/app/constants/ui-constants.js';
import { UI_COPY_AR } from '../src/i18n/ui-copy-ar.js';

const tokens = (s) => new Set(String(s).match(/\{\w+\}/g) || []);
// Singular forms that intentionally drop the count ("سجل واحد" = "1 record").
const ALLOW_DROPPED = new Set(['common.recordOne']);

const missing = Object.keys(UI_COPY).filter((k) => !(k in UI_COPY_AR));
const extra = Object.keys(UI_COPY_AR).filter((k) => !(k in UI_COPY));
const mismatched = Object.keys(UI_COPY).filter((k) => {
  if (!(k in UI_COPY_AR) || ALLOW_DROPPED.has(k)) return false;
  const a = tokens(UI_COPY[k]);
  const b = tokens(UI_COPY_AR[k]);
  return a.size !== b.size || [...a].some((t) => !b.has(t));
});

const report = (label, list) => list.length && console.log(`${label} (${list.length}):\n  ${list.join('\n  ')}`);
report('Missing Arabic', missing);
report('Arabic keys with no English source', extra);
report('Placeholder mismatch', mismatched);
const ok = !missing.length && !extra.length && !mismatched.length;
console.log(ok ? `i18n OK · ${Object.keys(UI_COPY).length} keys in English and Arabic` : 'i18n check failed');
process.exit(ok ? 0 : 1);
