export type CityArea = { name: string; areas: string[] };

export const CITIES: CityArea[] = [
  {
    name: 'Mumbai',
    areas: ['Andheri', 'Bandra', 'Borivali', 'Chembur', 'Colaba', 'Dadar', 'Goregaon', 'Juhu', 'Kandivali', 'Lower Parel', 'Malad', 'Powai', 'Thane', 'Vashi'],
  },
  {
    name: 'Delhi NCR',
    areas: ['Dwarka', 'Greater Kailash', 'Gurugram', 'Hauz Khas', 'Janakpuri', 'Karol Bagh', 'Noida', 'Rohini', 'Saket', 'Vasant Kunj'],
  },
  {
    name: 'Bengaluru',
    areas: ['BTM Layout', 'Electronic City', 'HSR Layout', 'Indiranagar', 'Jayanagar', 'Koramangala', 'MG Road', 'Rajajinagar', 'Whitefield', 'Yelahanka'],
  },
  {
    name: 'Hyderabad',
    areas: ['Banjara Hills', 'Gachibowli', 'Hitech City', 'Kondapur', 'Kukatpally', 'Madhapur', 'Miyapur', 'Secunderabad', 'Tellapur'],
  },
  {
    name: 'Pune',
    areas: ['Baner', 'Balewadi', 'Hadapsar', 'Hinjawadi', 'Kharadi', 'Kothrud', 'Magarpatta', 'Shivajinagar', 'Viman Nagar'],
  },
  {
    name: 'Chennai',
    areas: ['Adyar', 'Anna Nagar', 'Besant Nagar', 'Guindy', 'Kilpauk', 'Nungambakkam', 'Porur', 'T. Nagar', 'Velachery'],
  },
  {
    name: 'Kolkata',
    areas: ['Ballygunge', 'Behala', 'Gariahat', 'Lake Town', 'New Town', 'Park Street', 'Rashbehari', 'Salt Lake', 'Sector V'],
  },
  {
    name: 'Ahmedabad',
    areas: ['Bodakdev', 'Chandkheda', 'Ghatlodia', 'Maninagar', 'Navrangpura', 'Prahlad Nagar', 'Satellite', 'Vastrapur'],
  },
];

export const CITY_NAMES = CITIES.map((c) => c.name);

export function areasFor(city: string): string[] {
  return CITIES.find((c) => c.name === city)?.areas ?? [];
}

const STORAGE_KEY = 'tc.location';

export type SavedLocation = {
  city: string;
  area: string;
  lat?: number;
  lng?: number;
  source?: 'manual' | 'ip' | 'gps';
};

export function hasSavedLocation(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as SavedLocation;
    return Boolean(parsed?.city);
  } catch {
    return false;
  }
}

export function readLocation(): SavedLocation {
  if (typeof window === 'undefined') return { city: 'Mumbai', area: 'Andheri' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedLocation;
      if (parsed?.city) {
        return {
          city: parsed.city,
          area: parsed.area ?? areasFor(parsed.city)[0] ?? '',
          ...(typeof parsed.lat === 'number' ? { lat: parsed.lat } : {}),
          ...(typeof parsed.lng === 'number' ? { lng: parsed.lng } : {}),
          ...(parsed.source ? { source: parsed.source } : {}),
        };
      }
    }
  } catch {
    /* ignore */
  }
  return { city: 'Mumbai', area: 'Andheri' };
}

export function writeLocation(loc: SavedLocation) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('tc:location', { detail: loc }));
}
