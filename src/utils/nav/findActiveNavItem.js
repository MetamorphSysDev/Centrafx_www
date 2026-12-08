function pathMatches(itemPath, pathname, end) {
  if (end) return pathname === itemPath;
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

/** The most specific nav item whose path matches `pathname`, or null. */
export function findActiveNavItem(groups, pathname) {
  let best = null;
  for (const group of groups) {
    for (const item of group.items || []) {
      if (!item.path || !pathMatches(item.path, pathname, item.end)) continue;
      if (!best || item.path.length > best.path.length) best = item;
    }
  }
  return best;
}
