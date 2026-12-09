const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGES = 20;

/**
 * Walks a paginated list until every row is loaded, or MAX_PAGES is hit.
 * `fetchPage` receives `{ page, pageSize }` and returns `{ items, total }`.
 */
export async function fetchAllPages(fetchPage, { pageSize = DEFAULT_PAGE_SIZE, maxPages = MAX_PAGES } = {}) {
  const items = [];
  let total = 0;
  let page = 1;

  while (page <= maxPages) {
    const parsed = await fetchPage({ page, pageSize });
    const batch = Array.isArray(parsed?.items) ? parsed.items : [];
    const reported = Number(parsed?.total);
    total = Number.isFinite(reported) && reported >= 0 ? reported : items.length + batch.length;
    const firstId = batch[0]?.uuid || batch[0]?.id || batch[0]?.user_uuid;
    const repeated = page > 1 && firstId && items.some((row) => (row.uuid || row.id || row.user_uuid) === firstId);
    if (repeated) {
      return { items, total: Math.max(total, items.length), truncated: items.length < total };
    }
    items.push(...batch);
    if (batch.length === 0 || batch.length < pageSize || items.length >= total) {
      return { items, total: Math.max(total, items.length), truncated: false };
    }
    page += 1;
  }

  return { items, total: Math.max(total, items.length), truncated: items.length < total };
}
