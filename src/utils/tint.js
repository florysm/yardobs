// "#dc2626" at 14% → "rgba(220, 38, 38, 0.14)". Used instead of color-mix(),
// which old Safari (iOS 10) drops, leaving no background at all.
export function tint(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
