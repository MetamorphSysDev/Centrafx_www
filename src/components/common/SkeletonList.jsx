import { resolveCopy } from '@/utils/helpers/copy';

/** Placeholder rows in the shape of the list that is loading (DESIGN.md: never a spinner alone). */
function SkeletonList({ rows = 5, className }) {
  return (
    <ul
      className={['tk-skel-list', className].filter(Boolean).join(' ')}
      aria-busy="true"
      aria-label={resolveCopy('common.loading')}
    >
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} aria-hidden="true">
          <span className="tk-skel tk-skel--title" />
          <span className="tk-skel tk-skel--line" />
          <span className="tk-skel tk-skel--short" />
        </li>
      ))}
    </ul>
  );
}

export default SkeletonList;
