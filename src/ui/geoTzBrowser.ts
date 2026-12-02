// Unified pure-JS coordinate -> IANA timezone lookup shared by Node and Browser (G2-03).
import tzlookup from '@photostructure/tz-lookup';

export function find(lat: number, lon: number): string[] {
  const tz = tzlookup(lat, lon);
  return tz ? [tz] : ['Etc/UTC'];
}
