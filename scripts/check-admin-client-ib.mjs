// Regression checks for admin client/IB management review fixes.
// Usage: node scripts/check-admin-client-ib.mjs   (exit 1 on problems)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_PERMISSIONS, ROLE_PERMISSION_MAP } from '../src/app/constants/permission-constants.js';
import { UI_COPY } from '../src/app/constants/ui-constants.js';
import { UI_COPY_AR } from '../src/i18n/ui-copy-ar.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const failures = [];
const assert = (ok, message) => {
  if (!ok) failures.push(message);
};

assert(
  ROLE_PERMISSION_MAP.staff.includes(DATA_PERMISSIONS.USER_DELETE),
  'ROLE_PERMISSION_MAP.staff must include user-delete'
);

assert(UI_COPY['common.showMore'] && UI_COPY_AR['common.showMore'], 'common.showMore must exist in English and Arabic');
assert(UI_COPY['common.noMatches'] && UI_COPY_AR['common.noMatches'], 'common.noMatches must exist in English and Arabic');

const ibConfirmEn = UI_COPY['ibs.confirm.delete'] || '';
const ibConfirmAr = UI_COPY_AR['ibs.confirm.delete'] || '';
for (const [locale, text, needles] of [
  ['en', ibConfirmEn, ['brokers', 'invitations', 'announcements', 'private rooms', '{name}']],
  ['ar', ibConfirmAr, ['وسطاؤه', 'دعواته', 'الإعلانات', 'غرف الدردشة', '{name}']],
]) {
  for (const needle of needles) {
    assert(text.includes(needle), `ibs.confirm.delete (${locale}) must mention ${needle}`);
  }
}

const clientsPage = read('src/pages/admin/ClientsPage.jsx');
assert(clientsPage.includes('return true;') && clientsPage.includes('return false;'), 'ClientsPage act() must report success or failure');
assert(
  clientsPage.includes('if (deleted && profileFor?.user_uuid === row.user_uuid) setProfileFor(null);'),
  'ClientsPage must close the profile only after a successful delete'
);

const selectField = read('src/components/forms/SelectField.jsx');
assert(selectField.includes("loadMoreLabel = 'common.showMore'"), 'SelectField loadMoreLabel must default to common.showMore');
assert(selectField.includes("emptyLabel = 'common.noMatches'"), 'SelectField emptyLabel must default to common.noMatches');
assert(
  selectField.includes('openList(hasMore ? items.length : Math.max(0, selectedIndex));'),
  'SelectField must keep the Show more row active after loading the next page'
);

const reassign = read('src/pages/admin/ReassignIbModal.jsx');
assert(reassign.includes('loaded: ibs.rows.length'), 'IB loaded count must use ibs.rows.length');
assert(reassign.includes('loadMoreLabel="clients.reassignMore"'), 'ReassignIbModal must pass reassignment load-more copy');
assert(reassign.includes('emptyLabel="clients.reassignNoMatches"'), 'ReassignIbModal must pass reassignment empty copy');

if (failures.length) {
  console.log(`admin client/IB checks failed (${failures.length}):`);
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exit(1);
}

console.log('admin client/IB checks OK');
