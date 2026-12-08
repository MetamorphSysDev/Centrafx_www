import { resolveCopy } from '@/utils/helpers/copy';
export function parseApiData(response) {
  const body = response?.data;
  if (body?.data !== undefined && !Array.isArray(body.data)) {
    return body.data;
  }
  return body?.data ?? body ?? null;
}

export function parsePaginatedResponse(response) {
  const body = response?.data;

  if (!body || typeof body !== 'object') {
    return { items: [], total: 0, page: 1, pageSize: 15 };
  }

  if (Array.isArray(body)) {
    return {
      items: body,
      total: body.length,
      page: 1,
      pageSize: body.length || 15,
    };
  }

  const items = Array.isArray(body.data)
    ? body.data
    : Array.isArray(body.items)
      ? body.items
      : Array.isArray(body.data?.items)
        ? body.data.items
        : [];

  return {
    items,
    total: Number(body.total ?? body.meta?.total ?? items.length) || 0,
    page: Number(body.page ?? body.meta?.page ?? 1) || 1,
    pageSize: Number(body.pageSize ?? body.meta?.pageSize ?? items.length) || 15,
  };
}

export function mapFieldErrors(errors) {
  if (!Array.isArray(errors)) return {};
  return errors.reduce((acc, item) => {
    const field = item?.field;
    const message = item?.message;
    if (field && message && !acc[field]) {
      acc[field] = message;
    }
    return acc;
  }, {});
}

export function toRejectedValue(error) {
  if (error && typeof error === 'object') {
    return {
      message: error.message || resolveCopy('common.unexpectedError'),
      status: error.status ?? null,
      code: error.data?.errorCode || error.data?.code || error.code || null,
      errors: Array.isArray(error.errors) ? error.errors : [],
    };
  }
  return {
    message: String(error || resolveCopy('common.unexpectedError')),
    status: null,
    code: null,
    errors: [],
  };
}

export function errorMessage(payload, fallback = null) {
  if (payload == null) return fallback;
  if (typeof payload === 'string') return payload;
  if (typeof payload.message === 'string' && payload.message) return payload.message;
  return fallback;
}

export function errorStatus(payload) {
  if (payload == null || typeof payload === 'string') return null;
  const status = Number(payload.status);
  return Number.isFinite(status) ? status : null;
}