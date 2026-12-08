import Button from '@/components/common/Button';
import { PAGE_SIZE } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function Pagination({ page = 1, total = 0, pageSize = PAGE_SIZE, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1);
  if (totalPages <= 1) return null;

  const prev = () => onPageChange?.(Math.max(1, page - 1));
  const next = () => onPageChange?.(Math.min(totalPages, page + 1));
  const label = resolveCopy('common.pageOf', { page, total: totalPages });

  return (
    <nav className="pagination" aria-label={label}>
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={prev}>
        common.previous
      </Button>
      <span className="pagination__label">{label}</span>
      <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={next}>
        common.next
      </Button>
    </nav>
  );
}

export default Pagination;
