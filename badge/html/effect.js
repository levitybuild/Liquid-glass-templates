/**
 * Tracks pointer highlight position across [data-lg-badge] chips for specular rim flow.
 */
export function attachGlassBadgeShimmer(el) {
  const onPointerMove = (e) => {
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    el.style.setProperty('--lg-px', `${x.toFixed(1)}%`);
    el.style.setProperty('--lg-py', `${y.toFixed(1)}%`);
  };
  el.addEventListener('pointermove', onPointerMove);
  return () => el.removeEventListener('pointermove', onPointerMove);
}
