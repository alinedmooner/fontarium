import { cx } from './cx';

/** Props for {@link LogoMark}. */
export interface LogoMarkProps {
  /** Frame size in CSS pixels; the dots span three quarters of it. Defaults to 32. */
  size?: number;
  /** Extra classes. */
  class?: string;
}

/**
 * The Alined Labs mark: three equal dots on a 45° diagonal, one diameter apart,
 * inside a 4×4 frame that carries half a dot of clear space on every side.
 *
 * Drawn in `currentColor`, so it follows the theme. Decorative: give the
 * surrounding link or heading the accessible name.
 *
 * @param props - See {@link LogoMarkProps}.
 */
export function LogoMark(props: LogoMarkProps) {
  return (
    <svg
      class={cx('al-logo__mark', props.class)}
      width={props.size ?? 32}
      height={props.size ?? 32}
      viewBox="0 0 4 4"
      aria-hidden="true"
    >
      <circle cx="1" cy="3" r="0.5" fill="currentColor" />
      <circle cx="2" cy="2" r="0.5" fill="currentColor" />
      <circle cx="3" cy="1" r="0.5" fill="currentColor" />
    </svg>
  );
}
