import { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../types';
import { ErrorBoundary } from './ErrorBoundary';

interface ResolvedPlace {
  lat: number;
  lng: number;
  name: string;
  address: string;
  placeId?: string;
}

const DEFAULT_REGION_CENTER = { lat: 30.3753, lng: 69.3451 };

function SahiwalPinOverlay({
  onResolved,
}: {
  onResolved: (place: ResolvedPlace) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [markerRef, markerEl] = useAdvancedMarkerRef();

  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);

  useEffect(() => {
    if (!placesLib || !map) return;

    let active = true;
    const locateShowroom = async () => {
      try {
        const response = await placesLib.Place.searchByText({
          textQuery: 'Daewoo Express Terminal Sahiwal Pakistan',
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
          maxResultCount: 1,
        });

        const first = response?.places?.[0];
        if (!active || !first?.location) return;

        const lat = first.location.lat();
        const lng = first.location.lng();
        const place: ResolvedPlace = {
          lat,
          lng,
          name: BUSINESS_INFO.brandName,
          address: first.formattedAddress || BUSINESS_INFO.location,
          placeId: first.id,
        };

        setResolvedPlace(place);
        onResolved(place);
        map.setCenter({ lat, lng });
        map.setZoom(15);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    };

    void locateShowroom();
    return () => {
      active = false;
    };
  }, [placesLib, map, onResolved]);

  if (!resolvedPlace) return null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: resolvedPlace.lat, lng: resolvedPlace.lng }}
        title={BUSINESS_INFO.brandName}
        onClick={() => setInfoOpen(true)}
      >
        <Pin
          background="#D4AF37"
          borderColor="#09090B"
          glyphColor="#09090B"
          scale={1.2}
        />
      </AdvancedMarker>

      {infoOpen && markerEl && (
        <InfoWindow
          anchor={markerEl}
          maxWidth={270}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-zinc-900">
            <p className="font-bold text-sm text-zinc-950">{BUSINESS_INFO.brandName}</p>
            <p className="text-xs text-zinc-600 mt-1">{BUSINESS_INFO.shortLocation}</p>
            <p className="text-xs text-zinc-700 mt-1">
              Contact: <span className="font-semibold">{BUSINESS_INFO.contactPerson}</span>
            </p>
            <a
              href={BUSINESS_INFO.telHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline mt-1.5"
            >
              <Phone className="w-3 h-3" />
              {BUSINESS_INFO.displayPhone}
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapFallbackCard() {
  const mapsQueryUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'Daewoo Terminal Sahiwal Pakistan'
  )}`;

  return (
    <div className="h-[400px] w-full rounded-2xl border border-[#C99A2E]/45 bg-[#FBF6E8] text-[#1C1508] flex flex-col items-center justify-center p-8 text-center">
      <div className="w-12 h-12 rounded-full border border-[#C99A2E]/50 bg-[#F4E9CC] flex items-center justify-center mb-4">
        <MapPin className="w-6 h-6 text-[#855D06]" />
      </div>
      <h4 className="font-display text-2xl font-bold text-[#1C1508]">{BUSINESS_INFO.brandName}</h4>
      <p className="text-sm text-[#4E3D1E] mt-2 max-w-sm">{BUSINESS_INFO.location}</p>
      <a
        href={mapsQueryUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#241A08] text-[#F5DC84] text-xs font-semibold uppercase tracking-wider rounded-lg hover:bg-[#38290E] transition-colors"
      >
        <Navigation className="w-4 h-4" />
        Open in Google Maps
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

export function SahiwalLocationMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);

  const handleResolved = useCallback((place: ResolvedPlace) => {
    setResolvedPlace(place);
  }, []);

  if (!apiKey) {
    return <MapFallbackCard />;
  }

  const directionsHref = resolvedPlace?.placeId
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        'Daewoo Terminal Sahiwal'
      )}&query_place_id=${encodeURIComponent(resolvedPlace.placeId)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        'Daewoo Terminal Sahiwal Pakistan'
      )}`;

  return (
    <ErrorBoundary fallback={<MapFallbackCard />}>
      <div className="relative rounded-2xl overflow-hidden border border-[#C99A2E]/45 shadow-lg bg-[#FFFEF9]">
        <div className="h-[380px] sm:h-[420px] w-full">
          <APIProvider apiKey={apiKey} libraries={['places', 'marker']} language="en" region="PK">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={DEFAULT_REGION_CENTER}
              defaultZoom={6}
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <SahiwalPinOverlay onResolved={handleResolved} />
            </GoogleMap>
          </APIProvider>
        </div>

        <div className="bg-[#F6E9C5] text-[#1C1508] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#C99A2E]/40">
          <div className="flex items-center gap-2.5 text-xs text-[#3B2E16]">
            <MapPin className="w-4 h-4 text-[#855D06] shrink-0" />
            <span>{resolvedPlace?.address || BUSINESS_INFO.location}</span>
          </div>
          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#855D06] hover:text-[#1C1508] whitespace-nowrap"
          >
            Get Directions
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </ErrorBoundary>
  );
}
