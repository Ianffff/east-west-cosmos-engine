// Pure-browser shim for `geo-tz/all` used ONLY by Vite's browser build alias.
// Keeps Gate-1-certified `src/engine/time.ts` 100% untouched on Node/Vitest while
// enabling full offline client-side coordinate -> IANA timezone lookup in browsers.
import tzlookup from 'tz-lookup';

export function find(lat: number, lon: number): string[] {
  const tz = tzlookup(lat, lon);
  return tz ? [tz] : ['Etc/UTC'];
}
