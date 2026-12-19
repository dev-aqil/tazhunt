"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { Coordinates, Venue } from "@/lib/contracts";

interface Props {
  origin: Coordinates;
  radius: number;
  venues: Venue[];
  selectedId: string | null;
  labels: Record<string, string>;
  onSelect: (id: string) => void;
}

export default function VenueMap({ origin, radius, venues, selectedId, labels, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [runtime, setRuntime] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);

  useEffect(() => {
    let disposed = false;
    let map: Leaflet.Map | undefined;
    void import("leaflet").then(L => {
      if (disposed || !container.current) return;
      map = L.map(container.current, { zoomControl: false, attributionControl: true, minZoom: 9 }).setView([origin.latitude, origin.longitude], 13);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      L.control.zoom({ position: "bottomleft" }).addTo(map);
      setRuntime({ L, map });
    });
    return () => { disposed = true; map?.remove(); };
    // Initialize once; location/radius updates are handled by the separate view effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!runtime) return;
    const { L, map } = runtime;
    const circle = L.circle([origin.latitude, origin.longitude], {
      radius: radius * 1000, color: "#15866a", weight: 1.5,
      dashArray: "6 5", fillColor: "#15866a", fillOpacity: 0.12,
    }).addTo(map);
    const anchor = L.circleMarker([origin.latitude, origin.longitude], {
      radius: 10, color: "#ffffff", weight: 3, fillColor: "#075b50", fillOpacity: 1,
    }).addTo(map);
    map.setMinZoom(9);
    const fitZoom = map.getBoundsZoom(circle.getBounds(), false, L.point(32, 32));
    map.setMinZoom(Math.max(9, Math.min(16, fitZoom) - 1));
    map.fitBounds(circle.getBounds(), { padding: [16, 16], maxZoom: 16 });
    return () => { circle.remove(); anchor.remove(); };
  }, [runtime, origin.latitude, origin.longitude, radius]);

  useEffect(() => {
    if (!runtime) return;
    const { L, map } = runtime;
    const layer = L.layerGroup().addTo(map);
    for (const venue of venues) {
      const badge = document.createElement("div");
      badge.className = "venue-pin" + (selectedId === venue.id ? " venue-pin-selected" : "");
      const icon = document.createElement("img");
      icon.src = "/icons/nearby.png";
      icon.alt = "";
      badge.append(icon);
      const text = document.createElement("span");
      text.textContent = venue.name + (labels[venue.id] ? " · " + labels[venue.id] : "");
      badge.append(text);
      const marker = L.marker([venue.latitude, venue.longitude], {
        icon: L.divIcon({ className: "venue-marker", html: badge, iconSize: [0, 0] }),
        title: venue.name,
        keyboard: true,
        riseOnHover: true,
        zIndexOffset: selectedId === venue.id ? 500 : 0,
      }).addTo(layer);
      marker.on("click", () => onSelect(venue.id));
    }
    return () => { layer.remove(); };
  }, [runtime, venues, selectedId, labels, onSelect]);

  useEffect(() => {
    if (!runtime || !container.current) return;
    const observer = new ResizeObserver(() => runtime.map.invalidateSize());
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [runtime]);

  return <div ref={container} className="travel-map" aria-label="Map of nearby mosques and surau" />;
}
