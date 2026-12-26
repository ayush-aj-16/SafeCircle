import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, Building2, Hospital, MapPin, Shield, ShieldCheck } from 'lucide-react';
import type { GeoPoint, ScoredRoute } from '../lib/safetyMath';
import type { SafePlaceItem, UnsafeZoneItem } from '../types/app';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface SafetyMapProps {
  center: GeoPoint;
  userLocation?: GeoPoint;
  safePlaces?: SafePlaceItem[];
  unsafeZones?: UnsafeZoneItem[];
  routes?: ScoredRoute[];
  selectedRouteId?: string;
  heightClass?: string;
  darkMode?: boolean;
  onSelectPlace?: (place: SafePlaceItem) => void;
  onMapClick?: (point: GeoPoint) => void;
  quotaExceeded?: boolean;
  showLegend?: boolean;
}

interface OverlayInstance {
  setMap: (map: unknown) => void;
}
interface MapsEventHandle {
  remove: () => void;
}
interface GoogleMapsGlobal {
  maps?: {
    Circle: new (opts: Record<string, unknown>) => OverlayInstance;
    Polyline: new (opts: Record<string, unknown>) => OverlayInstance;
  };
}

const MapOverlays: React.FC<{
  routes: ScoredRoute[];
  selectedRouteId?: string;
  unsafeZones: UnsafeZoneItem[];
  userLocation?: GeoPoint;
  onMapClick?: (point: GeoPoint) => void;
}> = ({ routes, selectedRouteId, unsafeZones, userLocation, onMapClick }) => {
  const map = useMap();
  const polylinesRef = useRef<OverlayInstance[]>([]);
  const circlesRef = useRef<OverlayInstance[]>([]);
  const clickListenerRef = useRef<MapsEventHandle | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  useEffect(() => {
    if (!map) return;
    clickListenerRef.current?.remove();
    const mapAny = map as unknown as {
      addListener: (event: string, cb: (e: { latLng?: { lat: () => number; lng: () => number } }) => void) => MapsEventHandle;
    };
    clickListenerRef.current = mapAny.addListener('click', (e) => {
      if (e.latLng && onMapClickRef.current) {
        onMapClickRef.current({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      }
    });
    return () => {
      clickListenerRef.current?.remove();
      clickListenerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const gMaps = (window as unknown as { google?: GoogleMapsGlobal }).google?.maps;
    if (!map || !gMaps) return;

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    unsafeZones.forEach((zone) => {
      const color =
        zone.riskLevel === 'high' ? '#E64560' : zone.riskLevel === 'medium' ? '#E89B3C' : '#9B7FE0';
      const circle = new gMaps.Circle({
        map,
        center: { lat: zone.lat, lng: zone.lng },
        radius: zone.radiusMeters,
        strokeColor: color,
        strokeOpacity: 0.72,
        strokeWeight: 1.5,
        fillColor: color,
        fillOpacity: 0.16,
      });
      circlesRef.current.push(circle);
    });

    routes.forEach((route) => {
      const isSelected = route.id === selectedRouteId;
      const strokeColor =
        route.tag === 'Safer Estimate'
          ? '#6F53C4'
          : route.tag === 'Balanced'
            ? '#5294E2'
            : '#E9779B';
      const line = new gMaps.Polyline({
        map,
        path: route.path,
        geodesic: true,
        strokeColor,
        strokeOpacity: isSelected ? 0.95 : 0.45,
        strokeWeight: isSelected ? 6 : 3.5,
        zIndex: isSelected ? 20 : 5,
      });
      polylinesRef.current.push(line);
    });

    if (userLocation) {
      const ring = new gMaps.Circle({
        map,
        center: userLocation,
        radius: 1000,
        strokeColor: '#8B6CE8',
        strokeOpacity: 0.28,
        strokeWeight: 1.5,
        fillColor: '#F1E9FF',
        fillOpacity: 0.18,
      });
      circlesRef.current.push(ring);
    }

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      circlesRef.current.forEach((c) => c.setMap(null));
      circlesRef.current = [];
    };
  }, [map, routes, selectedRouteId, unsafeZones, userLocation?.lat, userLocation?.lng]);

  return null;
};

const SchematicFallbackMap: React.FC<SafetyMapProps> = ({
  center,
  userLocation,
  safePlaces = [],
  unsafeZones = [],
  routes = [],
  selectedRouteId,
  heightClass = 'h-[360px]',
  onSelectPlace,
  onMapClick,
}) => {
  const allPts: GeoPoint[] = [
    center,
    ...(userLocation ? [userLocation] : []),
    ...safePlaces.map((p) => ({ lat: p.lat, lng: p.lng })),
    ...unsafeZones.map((z) => ({ lat: z.lat, lng: z.lng })),
    ...routes.flatMap((r) => r.path),
  ];
  const minLat = Math.min(...allPts.map((p) => p.lat)) - 0.004;
  const maxLat = Math.max(...allPts.map((p) => p.lat)) + 0.004;
  const minLng = Math.min(...allPts.map((p) => p.lng)) - 0.004;
  const maxLng = Math.max(...allPts.map((p) => p.lng)) + 0.004;

  const project = (pt: GeoPoint) => {
    const x = ((pt.lng - minLng) / Math.max(0.001, maxLng - minLng)) * 720 + 40;
    const y = (1 - (pt.lat - minLat) / Math.max(0.001, maxLat - minLat)) * 340 + 30;
    return { x, y };
  };

  return (
    <div
      className={`relative w-full ${heightClass} rounded-[28px] overflow-hidden border-2 border-white bg-gradient-to-br from-[#EEF7FF] via-[#FFF9F4] to-[#ECFBF2] shadow-[0_14px_34px_-16px_rgba(116,86,201,0.22)]`}
    >
      <svg
        viewBox="0 0 800 400"
        className="w-full h-full cursor-crosshair"
        onClick={(e) => {
          if (!onMapClick) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const rx = ((e.clientX - rect.left) / rect.width) * 800;
          const ry = ((e.clientY - rect.top) / rect.height) * 400;
          const lng = minLng + ((rx - 40) / 720) * (maxLng - minLng);
          const lat = maxLat - ((ry - 30) / 340) * (maxLat - minLat);
          onMapClick({ lat, lng });
        }}
      >
        <defs>
          <pattern id="sc-pastel-grid" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke="rgba(164,142,204,0.18)" strokeWidth="1" />
          </pattern>
        </defs>
        {/* Soft pastel city park & block patches */}
        <rect width="800" height="400" fill="url(#sc-pastel-grid)" />
        <rect x="65" y="45" width="145" height="90" rx="22" fill="#E4F5EA" opacity="0.7" />
        <rect x="560" y="210" width="170" height="105" rx="26" fill="#E5EFFF" opacity="0.65" />
        <rect x="295" y="265" width="130" height="75" rx="20" fill="#FFF1D9" opacity="0.65" />
        <rect x="520" y="38" width="140" height="76" rx="22" fill="#F1E9FF" opacity="0.62" />
        <path d="M 0 185 Q 240 165 440 205 T 800 170" fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" opacity="0.9" />
        <path d="M 240 0 Q 260 190 215 400" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" opacity="0.85" />
        <path d="M 540 0 Q 510 210 565 400" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" opacity="0.85" />

        {unsafeZones.map((zone) => {
          const p = project(zone);
          const color =
            zone.riskLevel === 'high' ? '#E64560' : zone.riskLevel === 'medium' ? '#E09234' : '#8B6CE8';
          const bgFill =
            zone.riskLevel === 'high' ? '#FFDFDA' : zone.riskLevel === 'medium' ? '#FFF1D9' : '#F1E9FF';
          return (
            <g key={zone.id}>
              <circle cx={p.x} cy={p.y} r={36} fill={bgFill} fillOpacity={0.68} stroke={color} strokeOpacity={0.75} strokeWidth={1.6} strokeDasharray="5 4" />
              <text
                x={p.x}
                y={zone.riskLevel === 'high' ? p.y - 43 : p.y + 50}
                textAnchor="middle"
                fill={color}
                fontSize="10"
                fontWeight="700"
                fontFamily="Arial, Inter, Helvetica Neue, sans-serif"
              >
                {zone.riskLevel === 'high' ? 'Caution (High)' : zone.riskLevel === 'medium' ? 'Caution' : 'Watch'}
              </text>
            </g>
          );
        })}

        {routes.map((route) => {
          const pts = route.path
            .map((p) => {
              const proj = project(p);
              return `${proj.x},${proj.y}`;
            })
            .join(' ');
          const isSelected = route.id === selectedRouteId;
          const color =
            route.tag === 'Safer Estimate'
              ? '#6F53C4'
              : route.tag === 'Balanced'
                ? '#4A90E2'
                : '#E9779B';
          return (
            <g key={route.id}>
              {isSelected && (
                <polyline
                  points={pts}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.85}
                />
              )}
              <polyline
                points={pts}
                fill="none"
                stroke={color}
                strokeWidth={isSelected ? 5.5 : 3}
                strokeOpacity={isSelected ? 0.95 : 0.45}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {safePlaces.map((place) => {
          const p = project(place);
          const fill =
            place.type === 'police'
              ? '#6F53C4'
              : place.type === 'hospital'
                ? '#E64560'
                : place.type === 'campus_helpdesk'
                  ? '#4A90E2'
                  : '#2D8A64';
          return (
            <g
              key={place.id}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlace?.(place);
              }}
            >
              <circle cx={p.x} cy={p.y} r={12} fill="#FFFFFF" opacity="0.9" />
              <circle cx={p.x} cy={p.y} r={8.5} fill={fill} stroke="#FFFFFF" strokeWidth={2} />
            </g>
          );
        })}

        {userLocation && (() => {
          const u = project(userLocation);
          return (
            <g>
              <circle cx={u.x} cy={u.y} r={54} fill="#F1E9FF" fillOpacity={0.35} stroke="#8B6CE8" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="4 4" />
              <circle cx={u.x} cy={u.y} r={14} fill="#FCE8F0" stroke="#E64560" strokeWidth={1.5} />
              <circle cx={u.x} cy={u.y} r={7} fill="#E64560" stroke="#FFFFFF" strokeWidth={2} />
            </g>
          );
        })()}
      </svg>
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/90 backdrop-blur-md border border-[#EFE4EE] px-4 py-2 text-xs text-[#6E5F7E] shadow-sm">
        <span className="font-semibold text-[#493B59]">Pastel Schematic Map (Offline Coordinate Plot)</span>
        <span className="tabular-nums font-mono text-[11px]">
          {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
};

export const SafetyMap: React.FC<SafetyMapProps> = (props) => {
  const {
    center,
    userLocation,
    safePlaces = [],
    unsafeZones = [],
    routes = [],
    selectedRouteId,
    heightClass = 'h-[360px]',
    onSelectPlace,
    onMapClick,
    quotaExceeded = false,
    showLegend = true,
  } = props;

  const [activePlace, setActivePlace] = useState<SafePlaceItem | null>(null);
  const [useOfflinePlot, setUseOfflinePlot] = useState(false);

  const shouldUseFallback =
    !MAPS_API_KEY || quotaExceeded || useOfflinePlot || (typeof navigator !== 'undefined' && !navigator.onLine);

  const iconForType = (type: SafePlaceItem['type']) => {
    if (type === 'police') return <Shield className="w-3.5 h-3.5 text-white" />;
    if (type === 'hospital') return <Hospital className="w-3.5 h-3.5 text-white" />;
    if (type === 'campus_helpdesk') return <ShieldCheck className="w-3.5 h-3.5 text-white" />;
    if (type === 'safe_establishment') return <Building2 className="w-3.5 h-3.5 text-white" />;
    return <MapPin className="w-3.5 h-3.5 text-white" />;
  };

  const colorForType = (type: SafePlaceItem['type']) => {
    if (type === 'police') return 'bg-[#6F53C4] border-white';
    if (type === 'hospital') return 'bg-[#E64560] border-white';
    if (type === 'campus_helpdesk') return 'bg-[#4A90E2] border-white';
    return 'bg-[#2D8A64] border-white';
  };

  return (
    <div className="space-y-2.5 w-full">
      {shouldUseFallback ? (
        <SchematicFallbackMap {...props} />
      ) : (
        <div
          className={`relative w-full ${heightClass} rounded-[28px] overflow-hidden border-2 border-white shadow-[0_14px_34px_-16px_rgba(116,86,201,0.22)]`}
        >
          <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
            <GoogleMap
              defaultCenter={center}
              defaultZoom={14}
              mapId="DEMO_MAP_ID"
              colorScheme="LIGHT"
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <MapOverlays
                routes={routes}
                selectedRouteId={selectedRouteId}
                unsafeZones={unsafeZones}
                userLocation={userLocation}
                onMapClick={onMapClick}
              />

              {userLocation && (
                <AdvancedMarker position={userLocation} title="Your location (1km alert ring)">
                  <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#FCE8F0] border-2 border-[#E64560] shadow-sm">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#E64560] border-2 border-white" />
                  </div>
                </AdvancedMarker>
              )}

              {safePlaces.map((place) => (
                <AdvancedMarker
                  key={place.id}
                  position={{ lat: place.lat, lng: place.lng }}
                  title={place.name}
                  onClick={() => {
                    setActivePlace(place);
                    onSelectPlace?.(place);
                  }}
                >
                  <div
                    className={`w-7 h-7 rounded-full border-2 shadow-md flex items-center justify-center cursor-pointer ${colorForType(place.type)}`}
                  >
                    {iconForType(place.type)}
                  </div>
                </AdvancedMarker>
              ))}

              {unsafeZones.map((zone) => (
                <AdvancedMarker
                  key={zone.id}
                  position={{ lat: zone.lat, lng: zone.lng }}
                  title={`${zone.label} (${zone.riskLevel})`}
                >
                  <div
                    className={`w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-white shadow-sm ${
                      zone.riskLevel === 'high' ? 'bg-[#E64560]' : 'bg-[#E09234]'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                  </div>
                </AdvancedMarker>
              ))}

              {activePlace && (
                <InfoWindow
                  position={{ lat: activePlace.lat, lng: activePlace.lng }}
                  onCloseClick={() => setActivePlace(null)}
                >
                  <div className="p-1 max-w-[220px] text-[#493B59]">
                    <p className="font-display font-semibold text-xs leading-snug">{activePlace.name}</p>
                    <p className="text-[11px] text-[#6E5F7E] mt-1">{activePlace.address}</p>
                    <p className="text-[11px] text-[#493B59] mt-1">
                      Hours: {activePlace.hours} · Tel: {activePlace.phone}
                    </p>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {showLegend && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5F7E] px-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span>Lavender line: Safer estimate</span>
            <span aria-hidden="true">·</span>
            <span>Blue: Balanced</span>
            <span aria-hidden="true">·</span>
            <span>Peach ring: Caution zone</span>
            <span aria-hidden="true">·</span>
            <span>Outer halo: 1 km radius</span>
          </div>
          {MAPS_API_KEY && !quotaExceeded && (
            <button
              type="button"
              onClick={() => setUseOfflinePlot((v) => !v)}
              className="text-[#6F53C4] font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {useOfflinePlot ? 'Switch to Google Maps' : 'Preview offline plot'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
