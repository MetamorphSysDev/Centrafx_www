import { resolveCopy } from '@/utils/helpers/copy';

// The API writes notification titles in English. Known patterns are shown in the reader's language;
// anything else (announcement titles written by people) is shown as sent.
const PATTERNS = [
  [/^New signal · (.+)$/, 'notify.title.newSignal'],
  [/^Signal update · (.+)$/, 'notify.title.signalUpdate'],
  [/^Signal note · (.+)$/, 'notify.title.signalNote'],
];

const FIXED = {
  'New signal published': 'notify.title.newSignalPlain',
  'Signal updated': 'notify.title.signalUpdated',
  'New announcement': 'notify.title.newAnnouncement',
  'Game round scored': 'notify.title.gameScored',
  'Support replied': 'notify.title.supportReplied',
  'Event starting soon': 'notify.title.eventSoon',
};

export function localizeNotificationTitle(title) {
  const text = String(title || '');
  for (const [re, key] of PATTERNS) {
    const m = text.match(re);
    if (m) return resolveCopy(key, { instrument: m[1] });
  }
  return FIXED[text] ? resolveCopy(FIXED[text]) : text;
}
