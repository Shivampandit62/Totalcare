import { CITIES, type SavedLocation } from './locations';

type RawGeo = {
  city?: string;
  region?: string;
  lat?: number;
  lng?: number;
};

const CITY_ALIASES: Record<string, string> = {
  bombay: 'Mumbai',
  mumbai: 'Mumbai',
  'navi mumbai': 'Mumbai',
  thane: 'Mumbai',
  bangalore: 'Bengaluru',
  bengaluru: 'Bengaluru',
  delhi: 'Delhi NCR',
  'new delhi': 'Delhi NCR',
  noida: 'Delhi NCR',
  'greater noida': 'Delhi NCR',
  gurugram: 'Delhi NCR',
  gurgaon: 'Delhi NCR',
  faridabad: 'Delhi NCR',
  ghaziabad: 'Delhi NCR',
  hyderabad: 'Hyderabad',
  secunderabad: 'Hyderabad',
  pune: 'Pune',
  chennai: 'Chennai',
  madras: 'Chennai',
  kolkata: 'Kolkata',
  calcutta: 'Kolkata',
  ahmedabad: 'Ahmedabad',
};

function mapGeoToLocation(geo: RawGeo): SavedLocation | null {
  const rawCity = geo.city?.trim();
  if (!rawCity) return null;

  const lower = rawCity.toLowerCase();
  const mappedCity = CITY_ALIASES[lower];

  if (mappedCity) {
    const entry = CITIES.find((c) => c.name === mappedCity);
    const matchingArea = entry?.areas.find((a) => a.toLowerCase() === lower);
    return {
      city: mappedCity,
      area: matchingArea || (mappedCity === 'Delhi NCR' && lower !== 'delhi' && lower !== 'new delhi' ? rawCity : ''),
      ...(typeof geo.lat === 'number' && Number.isFinite(geo.lat) ? { lat: geo.lat } : {}),
      ...(typeof geo.lng === 'number' && Number.isFinite(geo.lng) ? { lng: geo.lng } : {}),
      source: 'ip',
    };
  }

  return {
    city: rawCity,
    area: geo.region?.trim() || '',
    ...(typeof geo.lat === 'number' && Number.isFinite(geo.lat) ? { lat: geo.lat } : {}),
    ...(typeof geo.lng === 'number' && Number.isFinite(geo.lng) ? { lng: geo.lng } : {}),
    source: 'ip',
  };
}

async function fetchJsonWithTimeout(url: string, ms = 5000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Detects the visitor's approximate city/area from their public IP address.
 * Tries ipwho.is first, then falls back to geojs.io. No API key required.
 */
export async function detectLocationByIp(): Promise<SavedLocation | null> {
  // Provider 1: ipwho.is
  try {
    const data = (await fetchJsonWithTimeout('https://ipwho.is/')) as {
      success?: boolean;
      city?: string;
      region?: string;
      latitude?: number;
      longitude?: number;
    };
    if (data && data.success !== false && data.city) {
      const mapped = mapGeoToLocation({
        city: data.city,
        region: data.region,
        lat: Number(data.latitude),
        lng: Number(data.longitude),
      });
      if (mapped) return mapped;
    }
  } catch {
    /* fall through to backup provider */
  }

  // Provider 2: geojs.io
  try {
    const data = (await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json')) as {
      city?: string;
      region?: string;
      latitude?: string;
      longitude?: string;
    };
    if (data?.city) {
      return mapGeoToLocation({
        city: data.city,
        region: data.region,
        lat: Number(data.latitude),
        lng: Number(data.longitude),
      });
    }
  } catch {
    /* ignore */
  }

  return null;
}
