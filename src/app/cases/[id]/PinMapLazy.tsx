"use client";

import dynamic from "next/dynamic";

const PinMap = dynamic(() => import("@/components/PinMap"), {
  ssr: false,
  loading: () => <div className="h-56 w-full animate-pulse rounded-2xl bg-line" />,
});

export default function PinMapLazy({ lat, lng }: { lat: number; lng: number }) {
  return <PinMap value={{ lat, lng }} className="h-56 w-full overflow-hidden rounded-2xl border border-line" />;
}
