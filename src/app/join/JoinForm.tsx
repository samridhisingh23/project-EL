"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { ANIMALS } from "@/lib/status";
import { DELHI, type LatLng } from "@/components/PinMap";

const PinMap = dynamic(() => import("@/components/PinMap"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-2xl bg-line" />,
});

export default function JoinForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [pos, setPos] = useState<LatLng>(DELHI);
  const [placed, setPlaced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (v: string) => setTypes((t) => (t.includes(v) ? t.filter((x) => x !== v) : [...t, v]));

  function useMyLocation() {
    if (!navigator.geolocation) return setError("Your browser can't share location. Drag the pin instead.");
    navigator.geolocation.getCurrentPosition(
      (g) => {
        setPos({ lat: g.coords.latitude, lng: g.coords.longitude });
        setPlaced(true);
      },
      () => setError("Couldn't get your location. Drag the pin to your base instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!placed) return setError("Please mark your base location on the map.");
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Please sign in again.");
      return setBusy(false);
    }
    const { error } = await supabase.from("organizations").insert({
      owner_id: user.id,
      name: name.trim(),
      phone: phone.trim(),
      area_note: area.trim() || null,
      lat: pos.lat,
      lng: pos.lng,
      animal_types: types,
    });
    if (error) {
      setError(error.message);
      return setBusy(false);
    }
    router.refresh();
  }

  const input = "mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-base outline-none focus:border-teal";

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <label className="block text-sm font-medium">
        Team or NGO name
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
      </label>
      <label className="block text-sm font-medium">
        Phone number for the team
        <input className={input} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={20} placeholder="+91 …" />
      </label>
      <label className="block text-sm font-medium">
        Area you cover (optional)
        <input className={input} value={area} onChange={(e) => setArea(e.target.value)} maxLength={120} placeholder="e.g. South Delhi" />
      </label>

      <fieldset>
        <legend className="text-sm font-medium">Animals you can handle</legend>
        <p className="text-sm text-muted">Leave all unticked if you take any animal.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ANIMALS.map((a) => (
            <label
              key={a.value}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm ${
                types.includes(a.value) ? "border-teal bg-teal-soft font-semibold" : "border-line bg-paper"
              }`}
            >
              <input type="checkbox" className="sr-only" checked={types.includes(a.value)} onChange={() => toggle(a.value)} />
              {a.emoji} {a.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm font-medium">Where is your base?</p>
        <p className="text-sm text-muted">Reports are sent to the nearest teams, so this matters. Drag the pin or tap the map.</p>
        <div className="mt-2">
          <PinMap value={pos} onChange={(p) => { setPos(p); setPlaced(true); }} />
        </div>
        <button type="button" onClick={useMyLocation} className="mt-2 w-full rounded-full border border-line bg-paper px-6 py-3 font-semibold hover:bg-teal-soft">
          📍 Use my current location
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>}

      <button type="submit" disabled={busy} className="w-full rounded-full bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-deep disabled:opacity-60">
        {busy ? "Submitting…" : "Submit for approval"}
      </button>
    </form>
  );
}
