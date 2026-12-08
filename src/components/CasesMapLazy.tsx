"use client";

import dynamic from "next/dynamic";
import type { MapPoint } from "./CasesMap";

const CasesMap = dynamic(() => import("./CasesMap"), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-2xl bg-line" />,
});

export default function CasesMapLazy({ points }: { points: MapPoint[] }) {
  return <CasesMap points={points} />;
}
