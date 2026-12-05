import { UI_COPY } from '@/app/constants/ui-constants';

export function resolveCopy(key, vars = {}) {
  if (key == null || key === '') return '';
  const raw = UI_COPY[key] ?? key;
  return String(raw).replace(/\{(\w+)\}/g, (_, token) =>
    vars[token] != null ? String(vars[token]) : `{${token}}`
  );
}

export function useCopy() {
  return { t: resolveCopy, resolveCopy };
}