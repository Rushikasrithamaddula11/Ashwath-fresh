import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Clock, AlertCircle, ExternalLink, Radio } from 'lucide-react';
import {
  loadGoogleMaps,
  isGoogleMapsConfigured,
  calculateDistanceKm,
  estimateEtaMinutes,
} from '../../utils/googleMapsLoader';
import { LiveLocation } from '../../types/ecommerce';
import { formatTimeAgo } from '../../utils/formatters';

interface LiveTrackingMapProps {
  storeLat: number;
  storeLng: number;
  destLat?: number;
  destLng?: number;
  destLabel: string;
  liveLocation: LiveLocation | null;
  orderStatus: string;
}

export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({
  storeLat,
  storeLng,
  destLat = 17.3498,
  destLng = 78.5594,
  destLabel,
  liveLocation,
  orderStatus,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const partnerMarkerRef = useRef<any>(null);
  const destMarkerRef = useRef<any>(null);
  const storeMarkerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [routeStats, setRouteStats] = useState<{ distanceText: string; durationText: string } | null>(
    null
  );

  const mapsConfigured = isGoogleMapsConfigured();

  const activePartnerLat = liveLocation?.lat ?? storeLat;
  const activePartnerLng = liveLocation?.lng ?? storeLng;

  const fallbackDistanceKm = calculateDistanceKm(
    activePartnerLat,
    activePartnerLng,
    destLat,
    destLng
  );
  const fallbackEtaMins = estimateEtaMinutes(fallbackDistanceKm);

  // Initialize Google Map once
  useEffect(() => {
    if (!mapsConfigured || !mapContainerRef.current) return;
    let cancelled = false;

    loadGoogleMaps()
      .then((google) => {
        if (cancelled || !mapContainerRef.current) return;
        const map = new google.maps.Map(mapContainerRef.current, {
          center: { lat: activePartnerLat, lng: activePartnerLng },
          zoom: 14,
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
        });

        storeMarkerRef.current = new google.maps.Marker({
          position: { lat: storeLat, lng: storeLng },
          map,
          title: 'ASHWATH Fresh Store',
          label: { text: 'S', color: '#ffffff', fontWeight: 'bold' },
        });

        destMarkerRef.current = new google.maps.Marker({
          position: { lat: destLat, lng: destLng },
          map,
          title: `Customer: ${destLabel}`,
          label: { text: 'C', color: '#ffffff', fontWeight: 'bold' },
        });

        partnerMarkerRef.current = new google.maps.Marker({
          position: { lat: activePartnerLat, lng: activePartnerLng },
          map,
          title: liveLocation?.partnerName || 'Delivery Partner',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#059669',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        });

        directionsRendererRef.current = new google.maps.DirectionsRenderer({
          map,
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: '#059669',
            strokeWeight: 5,
            strokeOpacity: 0.85,
          },
        });

        mapInstanceRef.current = map;
        setMapReady(true);
      })
      .catch((err) => {
        if (!cancelled) setMapError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [mapsConfigured]);

  // Update Live Delivery Partner Marker & Directions Route whenever liveLocation changes
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !(window as any).google?.maps) return;
    const google = (window as any).google;

    const origin = { lat: activePartnerLat, lng: activePartnerLng };
    const destination = { lat: destLat, lng: destLng };

    if (partnerMarkerRef.current) {
      partnerMarkerRef.current.setPosition(origin);
    }

    const directionsService = new google.maps.DirectionsService();
    directionsService.route(
      {
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result: any, status: string) => {
        if (status === 'OK' && result) {
          directionsRendererRef.current?.setDirections(result);
          const leg = result.routes?.[0]?.legs?.[0];
          if (leg) {
            setRouteStats({
              distanceText: leg.distance?.text || `${fallbackDistanceKm} km`,
              durationText: leg.duration?.text || `${fallbackEtaMins} mins`,
            });
          }
        }
      }
    );
  }, [mapReady, activePartnerLat, activePartnerLng, destLat, destLng]);

  const googleMapsDirUrl = `https://www.google.com/maps/dir/?api=1&origin=${activePartnerLat},${activePartnerLng}&destination=${destLat},${destLng}&travelmode=driving`;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Live Telemetry Top Bar */}
      <div className="p-4 sm:p-5 bg-emerald-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-700 flex items-center justify-center shrink-0">
            {liveLocation?.active ? (
              <Radio className="w-5 h-5 text-amber-300 animate-pulse" />
            ) : (
              <Navigation className="w-5 h-5 text-emerald-200" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black">
                {orderStatus === 'Delivered'
                  ? 'Order Delivered'
                  : liveLocation?.active
                  ? 'Live GPS Active'
                  : 'Awaiting Rider GPS'}
              </span>
              {liveLocation?.active && (
                <span className="bg-emerald-500 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                  LIVE
                </span>
              )}
            </div>
            <p className="text-[11px] text-emerald-200">
              {liveLocation?.updatedAt
                ? `Last updated ${formatTimeAgo(liveLocation.updatedAt)}`
                : 'Location sync starts automatically when rider begins delivery'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="bg-emerald-800/80 px-3 py-1.5 rounded-xl border border-emerald-700">
            <span className="text-[10px] text-emerald-300 block uppercase font-bold">Distance</span>
            <span className="font-black">
              {routeStats?.distanceText || `${fallbackDistanceKm} km`}
            </span>
          </div>
          <div className="bg-amber-400 text-emerald-950 px-3 py-1.5 rounded-xl">
            <span className="text-[10px] block uppercase font-bold">Est. Arrival</span>
            <span className="font-black flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {orderStatus === 'Delivered'
                ? 'Arrived'
                : routeStats?.durationText || `~${fallbackEtaMins} mins`}
            </span>
          </div>
        </div>
      </div>

      {/* Map Canvas or Setup Fallback */}
      {mapsConfigured && !mapError ? (
        <div ref={mapContainerRef} className="w-full h-72 sm:h-96 bg-slate-100" />
      ) : (
        <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
          <div className="flex items-start gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-slate-900">
                {mapError
                  ? `Google Maps Error: ${mapError}`
                  : 'Google Maps API Key Required for Embedded Map View'}
              </p>
              <p className="text-slate-500">
                Add <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_GOOGLE_MAPS_API_KEY</code> in your <code className="bg-slate-100 px-1.5 py-0.5 rounded">.env</code> file (with Maps JavaScript API & Directions API enabled) to render the interactive live route map here.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-emerald-700">
                {liveLocation?.active ? 'Delivery Partner Live GPS Coordinates' : 'Store Origin Coordinates'}
              </span>
              <p className="font-mono font-bold text-slate-900">
                {activePartnerLat.toFixed(5)}, {activePartnerLng.toFixed(5)}
              </p>
              <p className="text-[11px] text-slate-500">
                {liveLocation?.partnerName || 'ASHWATH Fresh Hub'}
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-amber-700">
                Delivery Destination
              </span>
              <p className="font-mono font-bold text-slate-900">
                {destLat.toFixed(5)}, {destLng.toFixed(5)}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{destLabel}</p>
            </div>
          </div>

          <a
            href={googleMapsDirUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl transition-colors"
          >
            <MapPin className="w-4 h-4" />
            <span>Open Live Route in Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

export default LiveTrackingMap;
