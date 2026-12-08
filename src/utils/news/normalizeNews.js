import { safeExternalUrl } from '@/utils/helpers/url';

/** Maps an API news row (snake_case or camelCase) to the shape the news views render. */
export function normalizeNewsItem(row) {
  if (!row) return null;
  return {
    id: row.uuid ?? row.id,
    title: row.title ?? row.headline ?? '',
    summary: row.summary ?? row.body ?? '',
    source: row.source ?? null,
    url: safeExternalUrl(row.url),
    publishedAt: row.published_at ?? row.publishedAt ?? null,
    instruments: Array.isArray(row.instruments) ? row.instruments : [],
    correction: row.correction ?? row.correction_note ?? null,
  };
}

export function normalizeNewsList(rows) {
  return (rows || []).map(normalizeNewsItem).filter((item) => item && item.id && item.title);
}
