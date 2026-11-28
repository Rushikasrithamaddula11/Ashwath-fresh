let googleMapsPromise: Promise<any> | null = null;

export const getGoogleMapsApiKey = () =>
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export const isGoogleMapsConfigured = () => {
  const key = getGoogleMapsApiKey();
  return Boolean(key && key !== 'YOUR_GOOGLE_MAPS_API_KEY');
};

export const loadGoogleMaps = (): Promise<any> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'));
  }

  if ((window as any).google?.maps) {
    return Promise.resolve((window as any).google);
  }

  const apiKey = getGoogleMapsApiKey();
  if (!isGoogleMapsConfigured()) {
    return Promise.reject(
      new Error('Google Maps API key is not configured in VITE_GOOGLE_MAPS_API_KEY')
    );
  }

  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places,geometry`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if ((window as any).google?.maps) {
        resolve((window as any).google);
      } else {
        reject(new Error('Google Maps SDK loaded without google.maps namespace'));
      }
    };
    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error('Failed to load Google Maps JavaScript API'));
    };
    document.head.appendChild(script);
  });

  return googleMapsPromise;
};

/**
 * Haversine distance in kilometers between two GPS points
 */
export const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
};

export const estimateEtaMinutes = (distanceKm: number, speedKmph = 24): number => {
  if (!distanceKm || distanceKm <= 0) return 5;
  return Math.max(3, Math.ceil((distanceKm / speedKmph) * 60));
};
