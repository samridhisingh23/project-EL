"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { DELHI } from "./PinMap";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  href: string;
  urgent?: boolean; // unanswered: shown in coral
};

export default function CasesMap({ points }: { points: MapPoint[] }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
    const m = new maplibregl.Map({
      container: el.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center: [DELHI.lng, DELHI.lat],
      zoom: 10,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const bounds = new maplibregl.LngLatBounds();
    for (const p of points) {
      // Build the popup from DOM nodes (never HTML strings) so labels can't inject markup.
      const box = document.createElement("div");
      const a = document.createElement("a");
      a.href = p.href;
      a.textContent = p.label;
      a.style.fontWeight = "600";
      box.appendChild(a);
      new maplibregl.Marker({ color: p.urgent ? "#e8553e" : "#0f6b6b" })
        .setLngLat([p.lng, p.lat])
        .setPopup(new maplibregl.Popup({ offset: 24 }).setDOMContent(box))
        .addTo(m);
      bounds.extend([p.lng, p.lat]);
    }
    if (points.length > 0) m.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 });

    return () => m.remove();
  }, [points]);

  return <div ref={el} className="h-80 w-full overflow-hidden rounded-2xl border border-line" />;
}
