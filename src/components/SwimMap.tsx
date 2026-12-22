"use client";

import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { gradeDotColor } from "@/lib/swim/ui";
import type { Beach, Pool, PoolStatus } from "@/lib/swim/types";

export interface SwimMapProps {
  pools: Pool[];
  beaches: Beach[];
  statuses: Record<string, PoolStatus>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLoc: { lat: number; lng: number } | null;
  fitKey: string;
}

const POOL_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>';
const BEACH_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12a10.06 10.06 1 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/></svg>';

function makePin(color: string, svg: string, selected: boolean, dim: boolean, openDot: boolean | null): L.DivIcon {
  const cls = ["sp-pin", selected ? "is-selected" : "", dim ? "is-dim" : ""].filter(Boolean).join(" ");
  const dot = openDot === null ? "" : `<span class="sp-dot${openDot ? "" : " is-closed"}"></span>`;
  return L.divIcon({
    className: "sp-pin-wrap",
    html: `<div class="${cls}" style="--pin:${color}">${svg}${dot}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

const USER_ICON = L.divIcon({
  className: "sp-pin-wrap",
  html: '<div class="sp-user-dot"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function MapController({
  points,
  selectedId,
  fitKey,
}: {
  points: { id: string; lat: number; lng: number }[];
  selectedId: string | null;
  fitKey: string;
}) {
  const map = useMap();
  const lastFitRef = useRef<string>("");

  useEffect(() => {
    if (fitKey === lastFitRef.current) return;
    lastFitRef.current = fitKey;
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds.pad(0.2), { animate: true });
  }, [fitKey, points, map]);

  useEffect(() => {
    if (!selectedId) return;
    const it = points.find((p) => p.id === selectedId);
    if (!it) return;
    map.flyTo([it.lat, it.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    // The map mounts inside a flexible grid cell; make sure Leaflet re-measures it.
    const id = window.setTimeout(() => map.invalidateSize(), 60);
    return () => window.clearTimeout(id);
  }, [map]);

  return null;
}

export default function SwimMap({ pools, beaches, statuses, selectedId, onSelect, userLoc, fitKey }: SwimMapProps) {
  const poolIcons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const p of pools) {
      const st = statuses[p.id];
      const dim = st ? !(st.state === "open" || st.state === "cleaning") : true;
      map.set(p.id, makePin(p.heated ? "#ea6a35" : "#1f96af", POOL_SVG, selectedId === p.id, dim, st ? st.state === "open" || st.state === "cleaning" : false));
    }
    return map;
  }, [pools, statuses, selectedId]);

  const beachIcons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const b of beaches) {
      map.set(b.id, makePin(gradeDotColor(b.grade), BEACH_SVG, selectedId === b.id, false, null));
    }
    return map;
  }, [beaches, selectedId]);

  const points = useMemo(
    () => [
      ...pools.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng })),
      ...beaches.map((b) => ({ id: b.id, lat: b.lat, lng: b.lng })),
    ],
    [pools, beaches],
  );

  return (
    <MapContainer
      center={[22.38, 114.15]}
      zoom={11}
      minZoom={10}
      scrollWheelZoom
      className="sp-map h-full w-full"
      data-testid="swim-map"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <MapController points={points} selectedId={selectedId} fitKey={fitKey} />
      {pools.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={poolIcons.get(p.id) as L.DivIcon}
          zIndexOffset={selectedId === p.id ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(p.id) }}
        />
      ))}
      {beaches.map((b) => (
        <Marker
          key={b.id}
          position={[b.lat, b.lng]}
          icon={beachIcons.get(b.id) as L.DivIcon}
          zIndexOffset={selectedId === b.id ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(b.id) }}
        />
      ))}
      {userLoc && <Marker position={[userLoc.lat, userLoc.lng]} icon={USER_ICON} zIndexOffset={900} />}
    </MapContainer>
  );
}
