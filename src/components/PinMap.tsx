"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type LatLng = { lat: number; lng: number };

// New Delhi city centre
export const DELHI: LatLng = { lat: 28.6139, lng: 77.209 };

type Props = {
  value: LatLng;
  onChange?: (p: LatLng) => void; // omit for a read-only map
  className?: string;
};

export default function PinMap({ value, onChange, className }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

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
      center: [value.lng, value.lat],
      zoom: 14,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const mk = new maplibregl.Marker({ color: "#e8553e", draggable: !!onChangeRef.current })
      .setLngLat([value.lng, value.lat])
      .addTo(m);
    mk.on("dragend", () => {
      const { lng, lat } = mk.getLngLat();
      onChangeRef.current?.({ lat, lng });
    });
    m.on("click", (e) => {
      if (!onChangeRef.current) return;
      mk.setLngLat(e.lngLat);
      onChangeRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    map.current = m;
    marker.current = mk;
    return () => m.remove();
    // The map is created once; later position changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    marker.current?.setLngLat([value.lng, value.lat]);
    map.current?.easeTo({ center: [value.lng, value.lat], duration: 400 });
  }, [value.lat, value.lng]);

  return <div ref={el} className={className ?? "h-72 w-full overflow-hidden rounded-2xl border border-line"} />;
}
