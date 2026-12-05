/** Vibration courte (Android et navigateurs compatibles ; ignorée ailleurs). */
export function buzz(pattern: number | number[] = 12) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
  } catch {}
}
