/** Geometry of the wheel, shared by the score, the welcome screen, the 404
 *  page, and the brand assets, so every daisy is the same daisy. */

/** One petal per check: 360 / 12. */
export const PETAL_STEP = 30;

/**
 * Outline of one upright petal, centred on x = 0 with the hub at the origin:
 * a round tip of the given width ending at `outer`, and two straight sides
 * that leave it as tangents (so there is no kink) and meet at `inner`. Put
 * `inner` inside the hub to give the petal a broad base.
 */
export function petalPath(inner: number, outer: number, width: number): string {
  const r = width / 2;
  const cy = r - outer;
  /* Angle between the sides and the axis, from the right triangle formed by
   * the meeting point, the tip's centre, and the point of tangency. */
  const sin = r / (outer - r - inner);
  const x = round(r * Math.sqrt(1 - sin * sin));
  const y = round(cy + r * sin);
  return `M0 ${-inner} L${-x} ${y} A${r} ${r} 0 1 1 ${x} ${y} Z`;
}

const round = (n: number) => Math.round(n * 100) / 100;
