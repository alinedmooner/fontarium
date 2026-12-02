import type { NavLink } from './AppShell';

/**
 * Primary navigation, in display order. Features add their entry here when
 * their route ships, so the bar never links to a page that does not exist.
 */
export const NAV_LINKS: readonly NavLink[] = [
  { href: '/', label: 'Library' },
  { href: '/preview', label: 'Preview' },
  { href: '/compare', label: 'Compare' },
  { href: '/pairings', label: 'Pair' },
  { href: '/scale', label: 'Scale' },
  { href: '/collections', label: 'Collections' },
  { href: '/gallery', label: 'Gallery' },
];
